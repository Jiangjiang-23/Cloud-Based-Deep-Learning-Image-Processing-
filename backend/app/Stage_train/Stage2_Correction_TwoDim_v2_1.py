import os
os.environ["CUDA_VISIBLE_DEVICES"] = "0,1,2"
os.environ["PYTORCH_CUDA_ALLOC_CONF"] = "expandable_segments:True"

import torch
import torch.nn as nn
from torch.amp import autocast, GradScaler
from torch.utils.data import random_split, DataLoader
from torchvision.utils import save_image, make_grid

import itertools
import argparse
# import os
import numpy as np
import random
import sys
import h5py 
from skimage import io

from utils import ReplayBuffer, LambdaLR, weights_init_normal, prepare_seed, prepare_device
from data import read_image, multi_random_crop, TrainDatasetFromFolder, get_sorted_list_slices_paths
from models import ResnetGenerator, Discriminator

# os.environ["CUDA_VISIBLE_DEVICES"] = "0,1,2"

# changed
def _strip_module_and_cleanup(sd: dict) -> dict:
    """去掉 'module.' 前缀，并移除不稳定的 BN 追踪键。"""
    out = {}
    for k, v in sd.items():
        if k.startswith("module."):
            k = k[len("module."):]
        if k.endswith("num_batches_tracked"):
            continue
        out[k] = v
    return out

def load_state_dict_flex(model: nn.Module, state_dict: dict, *, verbose: bool = True):
    """无论保存时是否用了 DataParallel，都能把权重正确灌进来。"""
    # 1) 先清理权重键名
    cleaned = _strip_module_and_cleanup(state_dict)

    # 2) 如果 model 是 DataParallel，取“里层”裸模型来加载
    target = model.module if isinstance(model, nn.DataParallel) else model

    # 3) 非严格加载，避免 BN buffer 等版本差异带来的噪音
    missing, unexpected = target.load_state_dict(cleaned, strict=False)
    if verbose:
        print(f"[load_state_dict_flex] missing={list(missing)}")
        print(f"[load_state_dict_flex] unexpected={list(unexpected)}")


#%% Functions
def prepare_data(create_training_testing_dataset, 
                 path_image_xz, 
                 path_image_yz,
                 crop_size,
                 num_crops,
                 
                 save_dir_crop_xz,
                 save_dir_crop_yz,
                 
                 test_ratio,
                 train_batch_size,
                 test_batch_size):
    

    if create_training_testing_dataset:
        # if os.path.exists(save_dir_crop_lr) and any(os.scandir(save_dir_crop_lr)):
        #     raise RuntimeError(f"Directory '{save_dir_crop_lr}' is not empty. Please empty it or choose a different directory.")
        # if os.path.exists(save_dir_crop_hr) and any(os.scandir(save_dir_crop_hr)):
        #     raise RuntimeError(f"Directory '{save_dir_crop_lr}' is not empty. Please empty it or choose a different directory.")

        image_xz = read_image(path_image=path_image_xz)
        image_yz = read_image(path_image=path_image_yz)

        print(image_xz.shape)
        print(image_yz.shape)
        print((crop_size, crop_size, crop_size))
        multi_random_crop(image_3d_lr=image_xz,
                          image_3d_hr=image_yz,
                          scale=int(1.0),
                          crop_size_lr=(crop_size, crop_size, crop_size),
                          num_lr_crops=num_crops,
                          save_dir_crop_lr=save_dir_crop_xz,
                          save_dir_crop_hr=save_dir_crop_yz,
                          base_filename_full = "crop_xz",
                          base_filename_roi = "crop_yz")
        
        # Free memory if needed
        del image_xz, image_yz
        
    dataset = TrainDatasetFromFolder(InImages_dir=save_dir_crop_xz, 
                                     OutImages_dir=save_dir_crop_yz)
        
    test_size = int(test_ratio * len(dataset))
    train_size = len(dataset) - test_size
    train_dataset, test_dataset = random_split(dataset, [train_size, test_size])
    
    train_dataloader = DataLoader(dataset=train_dataset, batch_size=train_batch_size, shuffle=True)
    test_dataloader = DataLoader(dataset=test_dataset, batch_size=test_batch_size, shuffle=False)
    return train_dataloader, test_dataloader


def prepare_nets(mode, 
                 crop_size,
                 gen_in_channels,
                 gen_base_filters,
                 gen_num_res_blocks,
                 disc_base_filters,
                 disc_num_inter_blocks):   
    #delete opt
    if mode.lower() == "train":

        netG_xz = ResnetGenerator(input_nc=gen_in_channels, 
                                  output_nc=gen_in_channels, 
                                  ngf=gen_base_filters, 
                                  norm_layer=nn.BatchNorm2d, 
                                  use_dropout=False, 
                                  n_blocks=gen_num_res_blocks, 
                                  padding_type='reflect')
        
        netG_xy = ResnetGenerator(input_nc=gen_in_channels, 
                                  output_nc=gen_in_channels, 
                                  ngf=gen_base_filters, 
                                  norm_layer=nn.BatchNorm2d, 
                                  use_dropout=False, 
                                  n_blocks=gen_num_res_blocks, 
                                  padding_type='reflect')
        
        inShape = (gen_in_channels, crop_size, crop_size)
        netD_xz = Discriminator(inShape=inShape, 
                                baseFilters=disc_base_filters, 
                                numInterBlocks=disc_num_inter_blocks)
        
        netD_xy = Discriminator(inShape=inShape, 
                                baseFilters=disc_base_filters, 
                                numInterBlocks=disc_num_inter_blocks)
        
        netD_xz_2 = Discriminator(inShape=inShape, 
                                  baseFilters=disc_base_filters, 
                                  numInterBlocks=disc_num_inter_blocks)
        
        netD_yz = Discriminator(inShape=inShape, 
                                baseFilters=disc_base_filters, 
                                numInterBlocks=disc_num_inter_blocks)
        
        # netG_xz.apply(weights_init_normal)
        # netG_xy.apply(weights_init_normal)
        netD_xz.apply(weights_init_normal)
        netD_xy.apply(weights_init_normal)
        netD_xz_2.apply(weights_init_normal)
        netD_yz.apply(weights_init_normal)
        
        return netG_xz, netG_xy, netD_xz, netD_xy, netD_xz_2, netD_yz

    elif mode.lower() == "inference":
            
        netG_xz = ResnetGenerator(input_nc=gen_in_channels, 
                                  output_nc=gen_in_channels, 
                                  ngf=gen_base_filters, 
                                  norm_layer=nn.BatchNorm2d, 
                                  use_dropout=False, 
                                  n_blocks=gen_num_res_blocks, 
                                  padding_type='reflect')
        
        netG_xy = ResnetGenerator(input_nc=gen_in_channels, 
                                  output_nc=gen_in_channels, 
                                  ngf=gen_base_filters, 
                                  norm_layer=nn.BatchNorm2d, 
                                  use_dropout=False, 
                                  n_blocks=gen_num_res_blocks, 
                                  padding_type='reflect')
        return netG_xz, netG_xy
    
    else:
        raise ValueError(f"Unknown mode '{mode}'. Expected 'train' or 'inference'.")
        
#%%
def random_slice_from_3d(image_3d):
    """
    Randomly selects a dimension (0, 1, or 2) in the 3D image
    and returns a randomly selected slice along that dimension.

    Args:
        image_3d (np.ndarray or torch.Tensor): A 3D array with shape (D, H, W) or (H, W, D) or similar.

    Returns:
        slice_2d: A 2D slice from the image.
        dim: The dimension along which the slice was taken.
        idx: The index of the selected slice in that dimension.
    """
    assert image_3d.ndim == 3, "Input must be a 3D image"
    
    dim = random.choice([0, 1, 2])  # Choose dimension
    max_index = image_3d.shape[dim]
    idx = random.randint(0, max_index - 1)  # Random index in chosen dimension

    if dim == 0:
        slice_2d = image_3d[idx, :, :]
    elif dim == 1:
        slice_2d = image_3d[:, idx, :]
    else:
        slice_2d = image_3d[:, :, idx]

    return slice_2d, dim, idx

@torch.no_grad()
def prepare_test(netG_xz=None, 
                 netG_xy=None, 
                 test_xz=None, 
                 test_yz=None, 
                 
                 dir_save_output=None, 
                 global_index=None, 
                 writer=None):
    """
    Generate and save super-resolved images using netG.

    Args:
        netG (nn.Module): Generator network.
        lr_image (Tensor): Low-resolution input image with shape (B, C, H, W).
        Hr_image (Tensor or None): Optional ground-truth HR image for comparison.
        dir_save_output (str): Directory where results are saved.
        global_index (int or str): Identifier for output file names.

    Returns:
        Tensor: Super-resolved images (B, C, H, W)
    """
    netG_xz.eval()
    netG_xy.eval()
    
    # test_xz = test_xz # b, c, x, y, z
    test_yz = test_yz # b, c, x, y, z
    b, c, x, y, z = test_yz.shape
    
    # Fix xz in test_yz
    test_yz_slice_xz = test_yz.view(b, c, x, y, z).permute(3, 0, 1, 2, 4).reshape(y * b, c, x, z) # .permute(2, 0, 1, 3) # y, b, x, z #
    gen_yz_slice_xz = netG_xz(test_yz_slice_xz)
    gen_yz_slice_xz = torch.clamp(gen_yz_slice_xz, 0, 1)
    
    # Fix xy in gen_yz from test_yz
    gen_yz_slice_xy = gen_yz_slice_xz.view(y, b, c, x, z).permute(4, 1, 2, 3, 0).reshape(z * b, c, x, y) # .permute(3, 1, 2, 0) # z, b, x, y #
    gen_yz_slice_xy = netG_xy(gen_yz_slice_xy)
    gen_yz_slice_xy = torch.clamp(gen_yz_slice_xy, 0, 1)
    
    gen_yz_slice_yz = gen_yz_slice_xy.view(z, b, c, x, y).permute(1, 2, 3, 4, 0).reshape(b, c, x, y, z) # .permute(1, 2, 3, 0) # b, x, y, z #
    
    for i in range(gen_yz_slice_yz.size(0)):
        index_xy = torch.randint(0, test_yz.shape[-1], (1,)).item()
        test_yz_slice_xy_single = test_yz[i][:, :, :, index_xy]  # [x, y, z]
        gen_yz_slice_xy_single = gen_yz_slice_yz[i][:, :, :, index_xy] # [x, y, z]
        
        index_xz = torch.randint(0, test_yz.shape[-2], (1,)).item()
        test_yz_slice_xz_single = test_yz[i][:, :, index_xz, :]# [x, y, z]
        gen_yz_slice_xz_single = gen_yz_slice_yz[i][:, :, index_xz, :] # [x, y, z]
        
        grid = grid = make_grid([test_yz_slice_xz_single, gen_yz_slice_xz_single, test_yz_slice_xy_single, gen_yz_slice_xy_single], nrow=2, padding=2)
        filename = f"AF&FAF_{global_index}_item_{i+1}.png" if global_index is not None else f"AF&FAF_item_{i+1}.png"
        
        path = os.path.join(dir_save_output, filename)
        save_image(grid, path)
        
        # gen_yz_slice_yz_single = gen_yz_slice_yz[i]  # [x, y, z]

        # gen_yz_slice_yz_single = (gen_yz_slice_yz_single.squeeze().cpu().numpy() * 255).astype(np.uint8)
        
        # filename = f"Fixed_test_yz_{global_index}_item_{i+1}.tif" if global_index is not None else f"Fixed_test_yz_item_{i+1}.tif"
        # path = os.path.join(dir_save_output, filename)
        # io.imsave(path, gen_yz_slice_yz_single, plugin='tifffile', imagej=True, check_contrast=False)
        
        # if writer is not None:
        #     writer.add_image(f'Test/LR_SR_HR_Grid_{global_index}_item_{i+1}', gen_yz_slice_yz_single, global_index)
            
    netG_xz.train()
    netG_xy.train()
    return None
#%%

def train(opt, directories):

    # Prepare seed
    prepare_seed(opt.seed)
    
    # Prepare device
    device = prepare_device(use_cuda=opt.use_cuda, gpu_index=opt.gpu_index)


    netG_xz, netG_xy, netD_xz, netD_xy, netD_xz_2, netD_yz = prepare_nets(
        mode=opt.mode,
        crop_size=opt.crop_size,
        gen_in_channels=opt.gen_in_channels,
        gen_base_filters=opt.gen_baseFilters,
        gen_num_res_blocks=opt.gen_numResBlocks,
        disc_base_filters=opt.disc_baseFilters,
        disc_num_inter_blocks=opt.disc_numInterBlocks
    )

    netG_xz, netG_xy, netD_xz, netD_xy, netD_xz_2, netD_yz = (
        netG_xz.to(device),
        netG_xy.to(device),
        netD_xz.to(device),
        netD_xy.to(device),
        netD_xz_2.to(device),
        netD_yz.to(device)
    )

    

    if torch.cuda.device_count() > 1:
        print(f"🔧 Using {torch.cuda.device_count()} GPUs")
        netG_xz = nn.DataParallel(netG_xz)
        netG_xy = nn.DataParallel(netG_xy)
        netD_xz = nn.DataParallel(netD_xz)
        netD_xy = nn.DataParallel(netD_xy)
        netD_xz_2 = nn.DataParallel(netD_xz_2)
        netD_yz = nn.DataParallel(netD_yz)
    
    # Prepare data
    train_dataloader, test_dataloader = prepare_data(create_training_testing_dataset=opt.create_training_testing_dataset, 
                                                     path_image_xz=opt.path_image_xz, 
                                                     path_image_yz=opt.path_image_yz,
                                                     crop_size=opt.crop_size,
                                                     num_crops=opt.num_crops,
                                                     
                                                     save_dir_crop_xz=directories["train_xz_dir"],
                                                     save_dir_crop_yz=directories["train_yz_dir"],
                                                     
                                                     test_ratio=opt.test_ratio,
                                                     train_batch_size=opt.train_batch_size,
                                                     test_batch_size=opt.test_batch_size)

    # Prepare nets
    # netG_xz, netG_xy, netD_xz, netD_xy, netD_xz_2, netD_yz = prepare_nets(mode=opt.mode, 
    #                                                                       crop_size=opt.crop_size,
    #                                                                       gen_in_channels=opt.gen_in_channels,
    #                                                                       gen_base_filters=opt.gen_baseFilters,
    #                                                                       gen_num_res_blocks=opt.gen_numResBlocks,
    #                                                                       disc_base_filters=opt.disc_baseFilters,
    #                                                                       disc_num_inter_blocks=opt.disc_numInterBlocks)
    # netG_xz, netG_xy, netD_xz, netD_xy, netD_xz_2, netD_yz = netG_xz.to(device), netG_xy.to(device), netD_xz.to(device), netD_xy.to(device), netD_xz_2.to(device), netD_yz.to(device)
    
    # Prepare optims
    optimizer_G = torch.optim.Adam(itertools.chain(netG_xz.parameters(), netG_xy.parameters()), lr=opt.gen_lr, betas=(0.5, 0.999))
    optimizer_D_xz = torch.optim.Adam(netD_xz.parameters(), lr=opt.disc_lr, betas=(0.5, 0.999))
    optimizer_D_xy = torch.optim.Adam(netD_xy.parameters(), lr=opt.disc_lr, betas=(0.5, 0.999))
    optimizer_D_xz_2 = torch.optim.Adam(netD_xz_2.parameters(), lr=opt.disc_lr, betas=(0.5, 0.999))
    optimizer_D_yz = torch.optim.Adam(netD_yz.parameters(), lr=opt.disc_lr, betas=(0.5, 0.999))
    
    # Prepare schedulers
    lr_scheduler_G = torch.optim.lr_scheduler.LambdaLR(optimizer_G, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    lr_scheduler_D_xz = torch.optim.lr_scheduler.LambdaLR(optimizer_D_xz, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    lr_scheduler_D_xy = torch.optim.lr_scheduler.LambdaLR(optimizer_D_xy, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    lr_scheduler_D_xz_2 = torch.optim.lr_scheduler.LambdaLR(optimizer_D_xz_2, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    lr_scheduler_D_yz = torch.optim.lr_scheduler.LambdaLR(optimizer_D_yz, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    
    # Prepare autcast 
    scaler = GradScaler()
    
    # Prepare checkpoint resume
    resume_checkpoint_path = ""
    epoch = 0
    if opt.resume_latest_epoch:
        latest_ckpt = get_sorted_list_slices_paths(folder_path=directories["checkpoints_dir"], extension=".pt")
        if latest_ckpt:
            resume_checkpoint_path = latest_ckpt[-1]
        else:
            print("WARNING: --resume_latest_epoch is set, but no checkpoints found.")
    
    elif opt.resume_checkpoint_epoch and os.path.exists(os.path.join(directories["checkpoints_dir"], str(opt.resume_checkpoint_epoch) + '.pt')):
        resume_checkpoint_path = os.path.join(directories["checkpoints_dir"], str(opt.resume_checkpoint_epoch) + '.pt')
        
    if resume_checkpoint_path != "":
        print(f"Resuming training from {resume_checkpoint_path}")
        checkpoint = torch.load(resume_checkpoint_path, map_location=device)
    
        # netG_xz.load_state_dict(checkpoint['netG_xz_state_dict'])
        # netG_xy.load_state_dict(checkpoint['netG_xy_state_dict'])
        # netD_xz.load_state_dict(checkpoint['netD_xz_state_dict'])
        # netD_xy.load_state_dict(checkpoint['netD_xy_state_dict'])
        # netD_xz_2.load_state_dict(checkpoint['netD_xz_2_state_dict'])
        # netD_yz.load_state_dict(checkpoint['netD_yz_state_dict'])

        load_state_dict_flex(netG_xz, checkpoint['netG_xz_state_dict'])
        load_state_dict_flex(netG_xy, checkpoint['netG_xy_state_dict'])
        load_state_dict_flex(netD_xz, checkpoint['netD_xz_state_dict'])
        load_state_dict_flex(netD_xy, checkpoint['netD_xy_state_dict'])
        load_state_dict_flex(netD_xz_2, checkpoint['netD_xz_2_state_dict'])
        load_state_dict_flex(netD_yz, checkpoint['netD_yz_state_dict'])
        
        optimizer_G.load_state_dict(checkpoint['optimizer_G_state_dict'])
        optimizer_D_xz.load_state_dict(checkpoint['optimizer_D_xz_state_dict'])
        optimizer_D_xy.load_state_dict(checkpoint['optimizer_D_xy_state_dict'])
        optimizer_D_xz_2.load_state_dict(checkpoint['optimizer_D_xz_2_state_dict'])
        optimizer_D_yz.load_state_dict(checkpoint['optimizer_D_yz_state_dict'])

        lr_scheduler_G.load_state_dict(checkpoint['lr_scheduler_G_state_dict'])
        lr_scheduler_D_xz.load_state_dict(checkpoint['lr_scheduler_D_xz_state_dict'])
        lr_scheduler_D_xy.load_state_dict(checkpoint['lr_scheduler_D_xy_state_dict'])
        lr_scheduler_D_xz_2.load_state_dict(checkpoint['lr_scheduler_D_xz_2_state_dict'])
        lr_scheduler_D_yz.load_state_dict(checkpoint['lr_scheduler_D_yz_state_dict'])
               
        scaler.load_state_dict(checkpoint['scaler_state_dict'])
        
        epoch = checkpoint['epoch']  # Update starting epoch
        
        print(f"Checkpoint loaded. Resuming from epoch {epoch}")
    else:
        print("No checkpoint resumed. Starting training from scratch.")
    
    # Prepare loss
    criterion_GAN = torch.nn.MSELoss()
    criterion_identity = torch.nn.L1Loss()

    # Prepare replay buffers
    buffer_gen_yz_slice_xz = ReplayBuffer();
    buffer_gen_yz_slice_xy = ReplayBuffer();
    buffer_gen_yz_slice_xz_2 = ReplayBuffer();
    buffer_gen_yz_slice_yz = ReplayBuffer();
    
    # Prepare main loop
    global_index = 1
    for epoch in range(epoch, opt.n_epochs):
        for i,  (real_xz, real_yz) in enumerate(train_dataloader):
            # real_xz --> correct xz --> need fix xy, yz
            # real_yz --> correct yz --> need fix yz, xz
            # B, X, Y, Z
            # print(real_yz.max())
            # print(real_yz.min())
            # print(real_yz.dtype)
            # print(real_yz.shape)
            # image = real_yz[0]
            # plt.imshow(image[image.shape[0]//2, :, :], cmap="gray")
            # plt.show()
            # plt.imshow(image[ :, image.shape[1]//2, :], cmap="gray")
            # plt.show()
            # plt.imshow(image[ :, :, image.shape[2]//2], cmap="gray")
            # plt.show()
            
            # Prepare images
            # b, c, x, y, z
            real_xz = real_xz.to(dtype=torch.float32, device=device).unsqueeze(1) # HR
            real_yz = real_yz.to(dtype=torch.float32, device=device).unsqueeze(1) # LR
            real_xz = real_xz/255.0
            real_yz = real_yz/255.0
            b, c, x, y, z = real_yz.shape
            # Prepare labels 
            real_label = 1
            fake_label = 0
            # target_real = torch.full((real_xz.shape[-1],), real_label, dtype=torch.float, device=device)
            # target_fake = torch.full((real_xz.shape[-1],), fake_label, dtype=torch.float, device=device)
            
            # ====== Train generators ======
            optimizer_G.zero_grad()
            with autocast(device.type):
                
                real_xz_slice_xz = real_xz.view(b, c, x, y, z).permute(3, 0, 1, 2, 4).reshape(y * b, c, x, z) # .permute(2, 0, 1, 3) # y, b, x, z # 
                real_yz_slice_xz = real_yz.view(b, c, x, y, z).permute(3, 0, 1, 2, 4).reshape(y * b, c, x, z) # .permute(2, 0, 1, 3) # y, b, x, z # 
                
                gen_xz_slice_xz = netG_xz(real_xz_slice_xz)
                loss_identity_xz = criterion_identity(gen_xz_slice_xz, real_xz_slice_xz)
                
                # Fix xz in real_yz
                gen_yz_slice_xz = netG_xz(real_yz_slice_xz)
                # gen_yz_slice_xz = gen_yz_slice_xz.clamp(min=0, max=1)
                pred_fake_xz = netD_xz(gen_yz_slice_xz)
                loss_GAN_xz = criterion_GAN(pred_fake_xz, torch.full((pred_fake_xz.shape[-1],), real_label, dtype=torch.float, device=device))
                
                # loss_pixel_xz = criterion_identity(gen_yz_slice_xz, real_xz_slice_xz) * 1
                
                # Fix xy in gen_yz from real_yz
                gen_yz_slice_xy = gen_yz_slice_xz.view(y, b, c, x, z).permute(4, 1, 2, 3, 0).reshape(z * b, c, x, y) # .permute(3, 1, 2, 0) # z, b, x, y # 
                gen_yz_slice_xy = netG_xy(gen_yz_slice_xy)
                pred_fake_xy = netD_xy(gen_yz_slice_xy)
                loss_GAN_xy = criterion_GAN(pred_fake_xy, torch.full((pred_fake_xy.shape[-1],), real_label, dtype=torch.float, device=device))
                
                # maintain xz in gen_yz from real_yz
                gen_yz_slice_xz_2 = gen_yz_slice_xy.view(z, b, c, x, y).permute(4, 1, 2, 3, 0).reshape(y * b, c, x, z)  # .permute(3, 1, 2, 0) # y, b, x, z # 
                pred_fake_xz_2 = netD_xz_2(gen_yz_slice_xz_2)
                loss_GAN_xz_2 = criterion_GAN(pred_fake_xz_2, torch.full((pred_fake_xz_2.shape[-1],), real_label, dtype=torch.float, device=device))
                
                # loss_pixel_xz_2 = criterion_identity(gen_yz_slice_xz_2, real_xz_slice_xz) * 1
                
                # maintain yz in gen_yz from real_yz
                gen_yz_slice_yz = gen_yz_slice_xy.view(z, b, c, x, y).permute(3, 1, 2, 4, 0).reshape(x * b, c, y, z) # .permute(2, 1, 3, 0) # x, b, y, z # 
                pred_fake_yz = netD_yz(gen_yz_slice_yz)
                loss_GAN_yz = criterion_GAN(pred_fake_yz, torch.full((pred_fake_yz.shape[-1],), real_label, dtype=torch.float, device=device))

                real_yz_slice_yz = real_yz_slice_xz.view(y, b, c, x, z).permute(3, 1, 2, 0, 4).reshape(x * b, c, y, z) # .permute(2, 1, 0, 3) # x, b, y, z # 
                loss_pixel_yz = criterion_identity(gen_yz_slice_yz, real_yz_slice_yz) * 2

                loss_G = (loss_GAN_xz + loss_GAN_xz_2) * 0.6 + loss_GAN_xy + loss_GAN_yz + loss_identity_xz + loss_pixel_yz #+ loss_pixel_xz_2
            
            scaler.scale(loss_G).backward()
            if i % 1 == 0:
                scaler.step(optimizer_G)
                scaler.update()
                
            
            # ====== Train discriminatos ======
            # fix xz
            optimizer_D_xz.zero_grad()
            with autocast(device.type):
                pred_real_xz = netD_xz(real_xz_slice_xz)
                loss_D_real_xz = criterion_GAN(pred_real_xz, torch.full((pred_real_xz.shape[-1],), real_label, dtype=torch.float, device=device))
            
                gen_yz_slice_xz = buffer_gen_yz_slice_xz.push_and_pop(gen_yz_slice_xz)
               
                pred_fake_xz = netD_xz(gen_yz_slice_xz.detach())       
                loss_D_fake_xz = criterion_GAN(pred_fake_xz, torch.full((pred_fake_xz.shape[-1],), fake_label, dtype=torch.float, device=device))
                
                loss_D_xz = (loss_D_real_xz + loss_D_fake_xz) * 0.5
                
            scaler.scale(loss_D_xz).backward()
            if i % 1 == 0:
                scaler.step(optimizer_D_xz)
                scaler.update() 
            
            # fix xy
            optimizer_D_xy.zero_grad()
            with autocast(device.type):
                pred_real_xy = netD_xy(real_xz_slice_xz)
                loss_D_real_xy = criterion_GAN(pred_real_xy, torch.full((pred_real_xy.shape[-1],), real_label, dtype=torch.float, device=device))
            
                gen_yz_slice_xy = buffer_gen_yz_slice_xy.push_and_pop(gen_yz_slice_xy)
               
                pred_fake_xy = netD_xy(gen_yz_slice_xy.detach())       
                loss_D_fake_xy = criterion_GAN(pred_fake_xy, torch.full((pred_fake_xy.shape[-1],), fake_label, dtype=torch.float, device=device))
                
                loss_D_xy = (loss_D_real_xy + loss_D_fake_xy) * 0.5

            scaler.scale(loss_D_xy).backward()
            if i % 1 == 0:
                scaler.step(optimizer_D_xy)
                scaler.update() 
                   
            # maintain xz
            optimizer_D_xz_2.zero_grad()
            with autocast(device.type):
                pred_real_xz_2 = netD_xz_2(real_xz_slice_xz)
                loss_D_real_xz_2 = criterion_GAN(pred_real_xz_2, torch.full((pred_real_xz_2.shape[-1],), real_label, dtype=torch.float, device=device))
            
                gen_yz_slice_xz_2 = buffer_gen_yz_slice_xz_2.push_and_pop(gen_yz_slice_xz_2)
               
                pred_fake_xz_2 = netD_xz_2(gen_yz_slice_xz_2.detach())       
                loss_D_fake_xz_2 = criterion_GAN(pred_fake_xz_2, torch.full((pred_fake_xz_2.shape[-1],), fake_label, dtype=torch.float, device=device))
                
                loss_D_xz_2 = (loss_D_real_xz_2 + loss_D_fake_xz_2) * 0.5
                
            scaler.scale(loss_D_xz_2).backward()
            if i % 1 == 0:
                scaler.step(optimizer_D_xz_2)
                scaler.update() 
            
            # maintain yz
            optimizer_D_yz.zero_grad()
            with autocast(device.type):
                pred_real_yz = netD_yz(real_yz_slice_yz)
                loss_D_real_yz = criterion_GAN(pred_real_yz, torch.full((pred_real_yz.shape[-1],), real_label, dtype=torch.float, device=device))
            
                gen_yz_slice_yz = buffer_gen_yz_slice_yz.push_and_pop(gen_yz_slice_yz)
               
                pred_fake_yz = netD_yz(gen_yz_slice_yz.detach())       
                loss_D_fake_yz = criterion_GAN(pred_fake_yz, torch.full((pred_fake_yz.shape[-1],), fake_label, dtype=torch.float, device=device))
                
                loss_D_yz = (loss_D_real_yz + loss_D_fake_yz) * 0.5
                
            scaler.scale(loss_D_yz).backward()
            if i % 1 == 0:
                scaler.step(optimizer_D_yz)
                scaler.update() 
            
            # Prepare logging
            lr_G = optimizer_G.param_groups[0]['lr']
            lr_D_xz = optimizer_D_xz.param_groups[0]['lr']
            lr_D_xy = optimizer_D_xy.param_groups[0]['lr']
            lr_D_xz_2 = optimizer_D_xz_2.param_groups[0]['lr']
            lr_D_yz = optimizer_D_yz.param_groups[0]['lr']
                
            # Prepare logging
            sys.stdout.write(
                "\r[Iterations %d], " 
                "[Epoch %d/%d], [Batch %d/%d], "
                "[loss_G: %.6f], [loss_GAN_xz: %.6f], [loss_GAN_xz_2: %.6f], [loss_GAN_xy: %.6f], [loss_GAN_yz: %.6f], [loss_identity_xz: %.6f], [loss_pixel_yz: %.6f],"
                "[loss_D_xz: %.6f], [loss_D_xy: %.6f], [loss_D_xz_2: %.6f], [loss_D_yz: %.6f],"
                "[lr_G: %.6e], [lr_D_xz: %.6e], [lr_D_xy: %.6e], [lr_D_xz_2: %.6e], [lr_D_yz: %.6e]" %
                (
                    global_index, 
                    epoch + 1, opt.n_epochs,
                    i + 1, len(train_dataloader),
                    loss_G.item(), loss_GAN_xz.item(), loss_GAN_xz_2.item(), loss_GAN_xy.item(), loss_GAN_yz.item(), loss_identity_xz.item(), loss_pixel_yz.item(),
                    loss_D_xz.item(), loss_D_xy.item(), loss_D_xz_2.item(), loss_D_yz.item(),
                    lr_G, lr_D_xz, lr_D_xy, lr_D_xz_2, lr_D_yz,
                )
            )
            
            if global_index % opt.test_rate == 0:
                torch.cuda.empty_cache()
                
                for j, (test_xz, test_yz) in enumerate(test_dataloader):
                    test_xz = test_xz.to(dtype=torch.float32, device=device).unsqueeze(1) # LR
                    test_yz = test_yz.to(dtype=torch.float32, device=device).unsqueeze(1) # HR
                    test_xz = test_xz/255.0
                    test_yz = test_yz/255.0
                    # print(test_real_hr.max())
                    # print(test_real_hr.min())
                    # print(test_real_lr.max())
                    # print(test_real_lr.min())
                    
                    prepare_test(netG_xz=netG_xz, 
                                 netG_xy=netG_xy, 
                                 test_xz=test_xz, 
                                 test_yz=test_yz, 
                                 dir_save_output=directories["test_dir"], 
                                 global_index=f"Iter_{global_index}_Epoch_{epoch+1}_TestBatch_{j+1}", 
                                 )
                    
                    break # only one batch for testing
            global_index += 1
        
        # Prpare scheduler and lr update 
        lr_scheduler_G.step()
        lr_scheduler_D_xz.step()
        lr_scheduler_D_xy.step()
        lr_scheduler_D_xz_2.step()
        lr_scheduler_D_yz.step()
            
        # Prepare checkpoint
        checkpoint_epoch = epoch + 1
        checkpoint_path = os.path.join(directories["checkpoints_dir"], '{}.pt'.format(checkpoint_epoch))
        # torch.save({'epoch': checkpoint_epoch,
                    
        #             'netG_xz_state_dict': netG_xz.state_dict(),
        #             'netG_xy_state_dict': netG_xy.state_dict(),
        #             'netD_xz_state_dict': netD_xz.state_dict(),
        #             'netD_xy_state_dict': netD_xy.state_dict(),
        #             'netD_xz_2_state_dict': netD_xz_2.state_dict(),
        #             'netD_yz_state_dict': netD_yz.state_dict(),
                    
        #             'optimizer_G_state_dict': optimizer_G.state_dict(),
        #             'optimizer_D_xz_state_dict': optimizer_D_xz.state_dict(),
        #             'optimizer_D_xy_state_dict': optimizer_D_xy.state_dict(),
        #             'optimizer_D_xz_2_state_dict': optimizer_D_xz_2.state_dict(),
        #             'optimizer_D_yz_state_dict': optimizer_D_yz.state_dict(),
                    
        #             'lr_scheduler_G_state_dict': lr_scheduler_G.state_dict(),
        #             'lr_scheduler_D_xz_state_dict': lr_scheduler_D_xz.state_dict(),
        #             'lr_scheduler_D_xy_state_dict': lr_scheduler_D_xy.state_dict(),
        #             'lr_scheduler_D_xz_2_state_dict': lr_scheduler_D_xz_2.state_dict(),
        #             'lr_scheduler_D_yz_state_dict': lr_scheduler_D_yz.state_dict(),
                    
        #             'scaler_state_dict': scaler.state_dict(),
                    
        #             'opt': vars(opt)
        #             }, checkpoint_path)

        # 取“裸模型”（DP 时 .module，单卡时原模型）
        Gxz_to_save = netG_xz.module.state_dict() if isinstance(netG_xz, nn.DataParallel) else netG_xz.state_dict()
        Gxy_to_save = netG_xy.module.state_dict() if isinstance(netG_xy, nn.DataParallel) else netG_xy.state_dict()
        Dxz_to_save = netD_xz.module.state_dict() if isinstance(netD_xz, nn.DataParallel) else netD_xz.state_dict()
        Dxy_to_save = netD_xy.module.state_dict() if isinstance(netD_xy, nn.DataParallel) else netD_xy.state_dict()
        Dxz2_to_save = netD_xz_2.module.state_dict() if isinstance(netD_xz_2, nn.DataParallel) else netD_xz_2.state_dict()
        Dyz_to_save = netD_yz.module.state_dict() if isinstance(netD_yz, nn.DataParallel) else netD_yz.state_dict()

        torch.save({
            'epoch': checkpoint_epoch,

            'netG_xz_state_dict': Gxz_to_save,
            'netG_xy_state_dict': Gxy_to_save,
            'netD_xz_state_dict': Dxz_to_save,
            'netD_xy_state_dict': Dxy_to_save,
            'netD_xz_2_state_dict': Dxz2_to_save,
            'netD_yz_state_dict': Dyz_to_save,

            'optimizer_G_state_dict': optimizer_G.state_dict(),
            'optimizer_D_xz_state_dict': optimizer_D_xz.state_dict(),
            'optimizer_D_xy_state_dict': optimizer_D_xy.state_dict(),
            'optimizer_D_xz_2_state_dict': optimizer_D_xz_2.state_dict(),
            'optimizer_D_yz_state_dict': optimizer_D_yz.state_dict(),

            'lr_scheduler_G_state_dict': lr_scheduler_G.state_dict(),
            'lr_scheduler_D_xz_state_dict': lr_scheduler_D_xz.state_dict(),
            'lr_scheduler_D_xy_state_dict': lr_scheduler_D_xy.state_dict(),
            'lr_scheduler_D_xz_2_state_dict': lr_scheduler_D_xz_2.state_dict(),
            'lr_scheduler_D_yz_state_dict': lr_scheduler_D_yz.state_dict(),

            'scaler_state_dict': scaler.state_dict(),
            'opt': vars(opt)
        }, checkpoint_path)

    return None
#%%
@torch.no_grad()
def inference(opt, directories):
    
    # Prepare seed
    prepare_seed(opt.seed)
    
    # Prepare device
    device = prepare_device(use_cuda=opt.use_cuda, gpu_index=opt.gpu_index)
    
    # Prepare nets
    netG_xz, netG_xy = prepare_nets(mode=opt.mode, 
                                  crop_size=opt.crop_size,
                                  gen_in_channels=opt.gen_in_channels,
                                  gen_base_filters=opt.gen_baseFilters,
                                  gen_num_res_blocks=opt.gen_numResBlocks,
                                  disc_base_filters=opt.disc_baseFilters,
                                  disc_num_inter_blocks=opt.disc_numInterBlocks)
    netG_xz, netG_xy = netG_xz.to(device), netG_xy.to(device)

    checkpoint = torch.load(opt.inference_checkpoint_path, map_location=device, weights_only=True)
    load_state_dict_flex(netG_xz, checkpoint['netG_xz_state_dict'])
    load_state_dict_flex(netG_xy, checkpoint['netG_xy_state_dict'])
    # netG_xz.load_state_dict(checkpoint['netG_xz_state_dict'])
    # netG_xy.load_state_dict(checkpoint['netG_xy_state_dict'])
    netG_xz.eval()
    netG_xy.eval()
    
    # Prepare data
    image_yz = read_image(opt.path_image_yz) # x, y, z

    image_yz_slice_xz = torch.from_numpy(image_yz).unsqueeze(0) # 1, x, y, z
    image_yz_slice_xz = image_yz_slice_xz.permute(2, 0, 1, 3) # y, 1, x, z
    
    num_slices = image_yz_slice_xz.shape[0]
    bar_length = 40  # Length of progress bar
    processed_elements = 0
    
    for i in range(num_slices):
        slice_xz = image_yz_slice_xz[i].to(dtype=torch.float32, device=device).unsqueeze(0) # 1, 1, x, z
        # import matplotlib.pyplot as plt
        # plt.imshow(slice_xz[0, 0, :, :].cpu() , cmap="gray")
        # plt.show()
        
        slice_xz = slice_xz/255.0
        slice_xz = netG_xz(slice_xz) # 1, 1, x, z
        slice_xz = torch.clamp(slice_xz, 0, 1)
        
        slice_xz = (slice_xz * 255).to(torch.uint8).cpu() # 1, 1, x, z
        image_yz_slice_xz[i] = slice_xz

        # plt.imshow(slice_xz[0, 0, :, :], cmap="gray")
        # plt.show()
        
        # slice_xz = (slice_xz.squeeze().cpu().numpy() * 255).astype(np.uint8)
        # image_yz[:, i, :] = slice_xz
        
        # Calculate progress
        processed_elements = processed_elements + 1
        progress = processed_elements / num_slices
        block = int(round(bar_length * progress))
        progress_bar = f"\r[{'=' * block}{' ' * (bar_length - block)}] {processed_elements}/{num_slices} ({progress * 100:.2f}%)"
        sys.stdout.write(progress_bar)
        sys.stdout.flush()
    
    del netG_xz, slice_xz
    sys.stdout.write("\n")  # Move to the next line after completion
    
    image_yz_slice_xy = image_yz_slice_xz.permute(3, 1, 2, 0) # z, 1, x, y
    
    num_slices = image_yz_slice_xy.shape[0]
    bar_length = 40  # Length of progress bar
    processed_elements = 0
    
    for i in range(image_yz_slice_xy.shape[0]):
        slice_xy = image_yz_slice_xy[i].to(dtype=torch.float32, device=device).unsqueeze(0) # 1, 1, x, y
        slice_xy = slice_xy/255.0
        slice_xy = netG_xy(slice_xy) # 1, 1, x, y
        slice_xy = torch.clamp(slice_xy, 0, 1)
        
        slice_xy = (slice_xy * 255).to(torch.uint8).cpu() # 1, 1, x, y
        image_yz_slice_xy[i] = slice_xy
        
        # slice_xy = (slice_xy.squeeze().cpu().numpy() * 255).astype(np.uint8)
        # image_yz[:, :, i] = slice_xy

    
        # Calculate progress
        processed_elements = processed_elements + 1
        progress = processed_elements / num_slices
        block = int(round(bar_length * progress))
        progress_bar = f"\r[{'=' * block}{' ' * (bar_length - block)}] {processed_elements}/{num_slices} ({progress * 100:.2f}%)"
        sys.stdout.write(progress_bar)
        sys.stdout.flush()
    
    del netG_xy, slice_xy
    sys.stdout.write("\n")  # Move to the next line after completion
    
    # Save output
    image_yz_slice_xz = image_yz_slice_xz.permute(1, 2, 3, 0).squeeze(0) # x, y, z
    output_path = os.path.join(directories["inference_out_dir"], f"{opt.inference_out_name}.h5")
    with h5py.File(output_path, "w") as f:
        f.create_dataset("data", data=image_yz_slice_xz.numpy(), compression="gzip")
    
    output_path = os.path.join(directories["inference_out_dir"], f"{opt.inference_out_name}.tif")
    io.imsave(output_path, image_yz_slice_xz.numpy(), imagej=True, check_contrast=False)
    del image_yz_slice_xz
    
    return None

# def inference(opt, directories):
#     # —— 1. 固定随机种子 ——  
#     prepare_seed(opt.seed)

#     # —— 2. （可选）限制可见 GPU ——  
#     os.environ["CUDA_VISIBLE_DEVICES"] = "0,1,2"

#     # —— 3. 主设备 ——  
#     device = torch.device(
#         f"cuda:{opt.gpu_index}" if opt.use_cuda and torch.cuda.is_available() else "cpu"
#     )

#     # —— 4. 实例化网络并 DataParallel ——  
#     netG_xz, netG_xy = prepare_nets(mode="inference", 
#                                      crop_size=opt.crop_size,
#                                      gen_in_channels=opt.gen_in_channels,
#                                      gen_base_filters=opt.gen_baseFilters,
#                                      gen_num_res_blocks=opt.gen_numResBlocks,
#                                      disc_base_filters=opt.disc_baseFilters,
#                                      disc_num_inter_blocks=opt.disc_numInterBlocks)
#     if opt.use_cuda and torch.cuda.device_count() > 1:
#         netG_xz = nn.DataParallel(netG_xz)
#         netG_xy = nn.DataParallel(netG_xy)

#     # —— 5. 加载权重并搬到 GPU eval ——  
#     ckpt = torch.load(opt.inference_checkpoint_path, map_location="cpu")
#     netG_xz.load_state_dict(ckpt['netG_xz_state_dict'], strict=False)
#     netG_xy.load_state_dict(ckpt['netG_xy_state_dict'], strict=False)
#     netG_xz = netG_xz.to(device).eval()
#     netG_xy = netG_xy.to(device).eval()

#     # —— 6. 读取 3D 并转 Tensor ——  
#     image_yz = read_image(opt.path_image_yz)        # numpy (X,Y,Z)
#     tensor = torch.from_numpy(image_yz).unsqueeze(0) # shape (1,X,Y,Z)

#     # —— 7. 切成 XZ 平面 (Y,1,X,Z) 并归一化 ——  
#     slices_xz = tensor.permute(2,0,1,3).to(torch.float32) / 255.0  # 仍在 CPU
#     output_xz = torch.zeros_like(slices_xz)                       # 在 CPU

#     # —— 8. 分批推理 ——  
#     batch_size = 16  # 根据显存调
#     total = slices_xz.size(0)
#     for start in range(0, total, batch_size):
#         end = min(start + batch_size, total)
#         batch = slices_xz[start:end]       # (B,1,X,Z) 在 CPU
#         batch = batch.to(device)           # 搬到 GPU0，DataParallel 再分发
#         pred = netG_xz(batch)              # 在多卡上并行
#         pred = torch.clamp(pred, 0, 1)     # 保证 [0,1]
#         output_xz[start:end] = pred.cpu()  # 结果搬回 CPU

#     # —— 9. 转 uint8 并准备 XY 平面 ——  
#     output_xz = (output_xz * 255).to(torch.uint8)
#     slices_xy = output_xz.permute(3,1,2,0)         # (Z,1,X,Y)
#     output_xy = torch.zeros_like(slices_xy)

#     # —— 10. XY 平面分批推理 ——  
#     total = slices_xy.size(0)
#     for start in range(0, total, batch_size):
#         end = min(start + batch_size, total)
#         batch = slices_xy[start:end].to(device)
#         pred = netG_xy(batch)
#         pred = torch.clamp(pred, 0, 1)
#         output_xy[start:end] = pred.cpu()

#     # —— 11. 重组成 (X,Y,Z) 并保存 ——  
#     final = output_xy.permute(2,3,1,0).squeeze(2)  # (X,Y,Z)
#     h5_path = os.path.join(directories["inference_out_dir"], f"{opt.inference_out_name}.h5")
#     with h5py.File(h5_path, "w") as f:
#         f.create_dataset("data", data=final.numpy(), compression="gzip")
#     tif_path = os.path.join(directories["inference_out_dir"], f"{opt.inference_out_name}.tif")
#     io.imsave(tif_path, final.numpy(), imagej=True, check_contrast=False)

#     print("✅ Inference finished using multi-GPU.")


#%%
if __name__ == "__main__":

    parser = argparse.ArgumentParser()
    parser.add_argument('--mode', type=str, default="inference", help='starting epoch')
    # Parameters --> Prepare seed
    parser.add_argument('--seed', type=int, default=2025, help='starting epoch')
    # Parameters --> Prepare device
    parser.add_argument('--use_cuda', type=bool, default=True, help='starting epoch')
    parser.add_argument('--gpu_index', type=int, default=0, help='starting epoch')
    # Parameters --> Prepare data
    parser.add_argument('--create_training_testing_dataset', type=bool, default=False, help='starting epoch') 
    parser.add_argument('--path_image_xz', type=str, default="./Inference/Stage1/3D_SR_xz.h5", help='starting epoch') 
    parser.add_argument('--path_image_yz', type=str, default="./Inference/Stage1/3D_SR_yz.h5", help='starting epoch') 
    parser.add_argument('--crop_size', type=int, default=96, help='starting epoch') 
    parser.add_argument('--num_crops', type=int, default=2600, help='starting epoch') 
    parser.add_argument('--test_ratio', type=float, default=0.1, help='starting epoch') 
    parser.add_argument('--train_batch_size', type=int, default=4, help='starting epoch') 
    parser.add_argument('--test_batch_size', type=int, default=2, help='starting epoch')
    # Parameters --> Prepare nets
    parser.add_argument('--gen_in_channels', type=int, default=1, help='starting epoch')
    parser.add_argument('--gen_baseFilters', type=int, default=64, help='starting epoch')
    parser.add_argument('--gen_numResBlocks', type=int, default=4, help='starting epoch')
    parser.add_argument('--disc_baseFilters', type=int, default=64, help='starting epoch')
    parser.add_argument('--disc_numInterBlocks', type=int, default=2, help='starting epoch')
    # Parameters --> Prepare optimizers
    parser.add_argument('--gen_lr', type=float, default=0.00006, help='starting epoch')
    parser.add_argument('--disc_lr', type=float, default=0.00006, help='starting epoch')
    parser.add_argument('--decay_epoch', type=int, default=20, help='starting epoch')
    # Parameters --> Prepare checkpoint resume
    parser.add_argument('--resume_latest_epoch', type=bool, default=False, help='starting epoch')
    parser.add_argument('--resume_checkpoint_epoch', type=int, default=None, help='starting epoch')    
    # Parameters --> training
    parser.add_argument('--n_epochs', type=int, default=100, help='starting epoch')
    # parser.add_argument('--w_cycle_loss', type=float, default=10.0, help='starting epoch')
    parser.add_argument('--test_rate', type=int, default=100, help='starting epoch')
    # Parameters --> inference
    parser.add_argument('--inference_checkpoint_epoch', type=int, default=100, help='Directory to save model checkpoints')
    parser.add_argument('--inference_image_path', type=str, default="./cropped_volume_FULL.h5", help='Directory to save model checkpoints')
    parser.add_argument('--inference_out_name', type=str, default="3D_Final", help='Directory to save model checkpoints')
    opt = parser.parse_args()
    
    root_dir = "./"
    directories = {
        "checkpoints_dir":os.path.join(root_dir, "checkpoints", "Stage2"),
        "train_xz_dir": os.path.join(root_dir, "Train", "Stage2", "xz"),
        "train_yz_dir": os.path.join(root_dir, "Train", "Stage2", "yz"),
        "test_dir": os.path.join(root_dir, "Test", "Stage2"),
    
        "inference_out_dir": os.path.join(root_dir, "Inference", "Stage2"),
        }

    for directory in directories.values():
        os.makedirs(directory, exist_ok=True)

    
    if opt.mode.lower() == "train":
        train(opt, directories)
    
    elif opt.mode.lower() == "inference":

        if opt.inference_checkpoint_epoch is None:
            checkpoint_list, _ = get_sorted_list_slices_paths(directories["checkpoints_dir"], extension='.pt', return_slice_num=False)
            
            if checkpoint_list:
                inference_checkpoint_path = checkpoint_list[-1]
                inference_checkpoint_path = os.path.join(inference_checkpoint_path)
            else:
                raise ValueError("No checkpoint files found in the specified directory.")
        else:
            inference_checkpoint_path = os.path.join(directories["checkpoints_dir"], str(opt.inference_checkpoint_epoch) + '.pt')
    
        opt.inference_checkpoint_path = inference_checkpoint_path
        print(f"This checkpoint will be used for inference: {opt.inference_checkpoint_path}")

        print("Starting inference ...")
        inference(opt, directories)
    
    else:
        raise ValueError(f"Invalid mode: {opt.mode}. Expected 'train' or 'inference'.")

    
    
    
    
    
    
    
    
