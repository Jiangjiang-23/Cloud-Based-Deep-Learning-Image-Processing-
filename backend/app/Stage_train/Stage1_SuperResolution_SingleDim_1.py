import torch
import torch.nn as nn
from torch.utils.data import random_split, DataLoader
from torchvision.utils import save_image, make_grid
from torch.amp import autocast, GradScaler


import argparse
import itertools
import sys
import os
import h5py
import numpy as np
from skimage.io import imsave
from skimage.transform import  resize
from typing import Tuple, Union
from PIL import Image
Image.MAX_IMAGE_PIXELS = None

from utils import ReplayBuffer, LambdaLR, weights_init_normal, prepare_seed, prepare_device
from data import read_image, multi_random_crop, get_sorted_list_slices_paths, adjust_lr_voxel_size, TrainDatasetFromFolder
from models import GeneratorSR, Discriminator

#%% Functions
def prepare_data(create_training_testing_dataset, 
                 path_image_lr, 
                 path_image_hr,
                 voxel_size_lr,
                 voxel_size_hr,
                 crop_size,
                 num_crops,
                 
                 save_dir_crop_lr,
                 save_dir_crop_hr,
                 
                 test_ratio,
                 train_batch_size,
                 test_batch_size):
    
    image_3d_lr = read_image(path_image=path_image_lr)
    image_3d_lr, scale, adjusted_lr_voxel_size = adjust_lr_voxel_size(image_3d_lr, voxel_size_lr, voxel_size_hr)
        
    if create_training_testing_dataset:
        # if os.path.exists(save_dir_crop_lr) and any(os.scandir(save_dir_crop_lr)):
        #     raise RuntimeError(f"Directory '{save_dir_crop_lr}' is not empty. Please empty it or choose a different directory.")
        # if os.path.exists(save_dir_crop_hr) and any(os.scandir(save_dir_crop_hr)):
        #     raise RuntimeError(f"Directory '{save_dir_crop_lr}' is not empty. Please empty it or choose a different directory.")

        image_3d_hr = read_image(path_image=path_image_hr)
        
        multi_random_crop(image_3d_lr=image_3d_lr,
                          image_3d_hr=image_3d_hr,
                          scale=scale,
                          crop_size_lr=(crop_size, crop_size),
                          num_lr_crops=num_crops,
                          save_dir_crop_lr=save_dir_crop_lr,
                          save_dir_crop_hr=save_dir_crop_hr,
                          base_filename_full = "crop_lr",
                          base_filename_roi = "crop_hr")
        
        # Free memory if needed
        del image_3d_lr, image_3d_hr
        
    dataset = TrainDatasetFromFolder(InImages_dir=save_dir_crop_lr, 
                                     OutImages_dir=save_dir_crop_hr)
        
    test_size = int(test_ratio * len(dataset))
    train_size = len(dataset) - test_size
    train_dataset, test_dataset = random_split(dataset, [train_size, test_size])
    
    train_dataloader = DataLoader(dataset=train_dataset, batch_size=train_batch_size, shuffle=True)
    test_dataloader = DataLoader(dataset=test_dataset, batch_size=test_batch_size, shuffle=False)
    return train_dataloader, test_dataloader, scale, adjusted_lr_voxel_size
# from torch.utils.data import Dataset
    
# class TrainDatasetFromFolder(Dataset):
#     def __init__(self, InImages_dir, OutImages_dir, images_ext=""):
#         super(TrainDatasetFromFolder, self).__init__()
#         self.path_list_InImages, _ = get_sorted_list_slices_paths(folder_path=InImages_dir, 
#                                                                   extension=images_ext, 
#                                                                   return_slice_num=False)
#         self.path_list_OutImages_dir, _ = get_sorted_list_slices_paths(folder_path=OutImages_dir, 
#                                                                        extension=images_ext, 
#                                                                        return_slice_num=False)
#         assert len(self.path_list_InImages) == len(self.path_list_OutImages_dir), \
#         "Full and ROI image directories must contain the same number of images."

#     def __getitem__(self, index):
        
#         InImage = read_image(path_image=self.path_list_InImages[index])
#         OutImage = read_image(path_image=self.path_list_OutImages_dir[index])
#         return InImage, OutImage 

#     def __len__(self):
#         return len(self.path_list_InImages)
# def prepare_data(create_training_testing_dataset, 
#                  path_image_lr, 
#                  path_image_hr,
#                  voxel_size_lr,
#                  voxel_size_hr,
#                  crop_size,
#                  num_crops,
                 
#                  save_dir_crop_lr,
#                  save_dir_crop_hr,
                 
#                  test_ratio,
#                  train_batch_size,
#                  test_batch_size):
#     from skimage.io import imread
#     import random
#     import cv2
#     from torch.utils.data import Subset

    
#     lr = imread(path_image_lr)
#     # lr, scale, adjusted_lr_voxel_size = adjust_lr_voxel_size(lr, voxel_size_lr, voxel_size_hr)
    
#     if create_training_testing_dataset:
#         print("generatig crops...")
#         hr = imread(path_image_hr)
        
#         size=crop_size; size1 = crop_size
#         id = 0
#         sf = int(voxel_size_lr / voxel_size_hr)
#         h, w = size*sf, size*sf
        
#         pmax = [1,0.4,0.30,0.15]
#         pmin = [0.6,0.30,0.2,0]
#         for i in range(len(pmax)):
#             p1max = pmax[i]
#             p1min = pmin[i]
#             count=0
#             while 1: 
#                 y = random.randint(0, np.size(hr,0)-size*sf)
#                 x = random.randint(0, np.size(hr,1)-size1*sf)
#                 cropImgct = hr[(y):(y + h), (x):(x + w)]
#                 imgseg = np.array(cropImgct)
#                 porosity = np.sum(np.array(imgseg)<50)/np.size(imgseg)
#                 p1 = np.sum((np.array(imgseg) > 50) & (np.array(imgseg)< 108)) / np.size(imgseg)
#                 if (porosity < 0.003) & (p1 < p1max) & (p1 > p1min):
#                     cv2.imwrite(save_dir_crop_hr +'\\'+ str(id) + '.png', cropImgct)
#                     id +=1
#                     count+=1
#                 if i == 1 or i == 2:
#                     if count == 800:
#                         break
#                 if i == 0 or i == 3:
#                     if count == 500:
#                         break
                        
#         pmax = [1,0.4,0.28,0.15]
#         pmin = [0.5,0.30,0.2,0]  
#         ct1 = lr[347,:,:]   
#         id =0
#         h, w = size,size
#         for i in range(len(pmax)):
#             p1max = pmax[i]
#             p1min = pmin[i]
#             count=0
#             while 1: 
#                 y = random.randint(0, np.size(ct1,0)-size)
#                 x = random.randint(0, np.size(ct1,1)-size1)
#                 cropImgct = ct1[(y):(y + h), (x):(x + w)]
#                 imgseg = np.array(cropImgct)
#                 p1 = np.sum(np.array(imgseg)< 130) / np.size(imgseg)
#                 if (p1 < p1max) & (p1 > p1min):
#                     cv2.imwrite(save_dir_crop_lr +'\\'+ str(id) + '.png', cropImgct)
        
#                     id +=1
#                     count+=1
#                 if i == 1 or i == 2:
#                     if count == 800:
#                         break
#                 if i == 0 or i == 3:
#                     if count == 500:
#                         break
    
#     # dataset = TrainDatasetFromFolder(InImages_dir=save_dir_crop_lr, 
#     #                                  OutImages_dir=save_dir_crop_hr)
        
#     # test_size = int(test_ratio * len(dataset))
#     # train_size = len(dataset) - test_size
#     # train_dataset, test_dataset = random_split(dataset, [train_size, test_size])
    
#     # train_dataloader = DataLoader(dataset=train_dataset, batch_size=train_batch_size, shuffle=True)
#     # test_dataloader = DataLoader(dataset=test_dataset, batch_size=test_batch_size, shuffle=False)

#     # Prepare data
#     train_set = TrainDatasetFromFolder(InImages_dir=directories["train_lr_dir"], OutImages_dir=directories["train_hr_dir"])
#     train_dataloader = DataLoader(dataset=train_set, batch_size=train_batch_size, shuffle=True)
    
#     # subset_size = int(0.1 * len(train_set))  # e.g., 10% of training set
#     subset_size = 4
#     subset_indices = np.random.choice(len(train_set), subset_size, replace=False)
#     test_subset = Subset(train_set, subset_indices)
#     test_dataloader = DataLoader(dataset=test_subset, batch_size=test_batch_size, shuffle=False)
#     scale = 10
#     adjusted_lr_voxel_size = 10
#     return train_dataloader, test_dataloader, scale, adjusted_lr_voxel_size


def prepare_nets(mode: str,
                 lr_image_size: Tuple[int, int],
                 hr_image_size: Tuple[int, int],
                 lr_image_channels: int,
                 hr_image_channels: int,
                 gen_baseFilters: int,
                 gen_numResBlocks: int,
                 disc_baseFilters: int = None, 
                 disc_numInterBlocks: int = None) -> Union[nn.Module, Tuple[nn.Module, nn.Module, nn.Module, nn.Module]]:
    
    lr_image_shape = (lr_image_channels, *lr_image_size)
    hr_image_shape = (hr_image_channels, *hr_image_size)

    if mode.lower() == "train":
        netG_hr2lr = GeneratorSR(inShape=hr_image_shape, 
                                 outShape=lr_image_shape, 
                                 baseFilters=gen_baseFilters, 
                                 numResBlocks=gen_numResBlocks)
        
        netG_lr2hr = GeneratorSR(inShape=lr_image_shape, 
                                 outShape=hr_image_shape, 
                                 baseFilters=gen_baseFilters, 
                                 numResBlocks=gen_numResBlocks)
        
        netD_hr = Discriminator(inShape=hr_image_shape, 
                                baseFilters=disc_baseFilters, 
                                numInterBlocks=disc_numInterBlocks)
        
        netD_lr = Discriminator(inShape=lr_image_shape,
                                baseFilters=disc_baseFilters, 
                                numInterBlocks=disc_numInterBlocks)
        
        # Initialize weights
        netG_hr2lr.apply(weights_init_normal)
        netG_lr2hr.apply(weights_init_normal)
        netD_hr.apply(weights_init_normal)
        netD_lr.apply(weights_init_normal)

        return netG_hr2lr, netG_lr2hr, netD_hr, netD_lr
    
    elif mode.lower() == "inference":
        netG_lr2hr = GeneratorSR(inShape=lr_image_shape, 
                                 outShape=hr_image_shape, 
                                 baseFilters=gen_baseFilters, 
                                 numResBlocks=gen_numResBlocks)
        return netG_lr2hr
    
    else:
        raise ValueError(f"Unknown mode '{mode}'. Expected 'train' or 'inference'.")

@torch.no_grad()
def prepare_test(netG=None, 
                 real_lr=None, 
                 real_hr=None, 
                 
                 dir_save_output=None, 
                 global_index=None, 
                 writer=None):

    netG.eval()
    
    fake_hr = netG(real_lr)  # [B, C, H, W]
    fake_hr = torch.clamp(fake_hr, 0, 1)

    for i in range(fake_hr.size(0)):
        fake_hr_single = fake_hr[i] # [C, H, W]
        
        real_lr_single = real_lr[i] # [C, H, W]
        real_lr_single = torch.nn.functional.interpolate(real_lr_single.unsqueeze(0), size=fake_hr_single.shape[1:], mode='bilinear', align_corners=False).squeeze(0)
        if real_hr is not None:
            real_hr_single = real_hr[i]  # [C, H, W]
            
            # import matplotlib.pyplot as plt
            # plt.imshow(real_lr_single[0, :, :].detach().cpu(), cmap="gray")
            # plt.show()
            # plt.imshow(fake_hr_single[0, :, :].detach().cpu(), cmap="gray")
            # plt.show()
            
            grid = make_grid([real_lr_single, fake_hr_single, real_hr_single], nrow=3, padding=2, normalize=False)
            filename = f"LR&SR&HR_{global_index}_item_{i+1}.png" if global_index is not None else f"LR&SR&HR_item_{i+1}.png"
        
        else:
            grid = make_grid([real_lr_single, fake_hr_single], nrow=2, padding=2, normalize=False)
            filename = f"LR&SR_{global_index}_item_{i+1}.png" if global_index is not None else f"LR&SR_item_{i+1}.png"

        path = os.path.join(dir_save_output, filename)
        save_image(grid, path)
        
        if writer is not None:
            writer.add_image(f'Test/LR_SR_HR_Grid_{global_index}_item_{i+1}', grid, global_index)
            
    netG.train()


#%%
def train (opt, directories):

    # Prepare seed
    prepare_seed(opt.seed)
    
    # Prepare device
    device = prepare_device(use_cuda=opt.use_cuda, gpu_index=opt.gpu_index)
    
    # Prepare sf

    # Prepare data
    train_dataloader, test_dataloader, sf, adjusted_lr_voxel_size = prepare_data(create_training_testing_dataset=opt.create_training_testing_dataset, 
                                                                                path_image_lr=opt.path_image_lr, 
                                                                                path_image_hr=opt.path_image_hr,
                                                                                voxel_size_lr=opt.voxel_size_lr,
                                                                                voxel_size_hr=opt.voxel_size_hr,
                                                                                crop_size=opt.crop_size,
                                                                                num_crops=opt.num_crops,
                                                                               
                                                                                save_dir_crop_lr=directories["train_lr_dir"],
                                                                                save_dir_crop_hr=directories["train_hr_dir"],
                                                                                
                                                                                test_ratio=opt.test_ratio,
                                                                                train_batch_size=opt.train_batch_size,
                                                                                test_batch_size=opt.test_batch_size)

    # Prepare nets
    netG_hr2lr, netG_lr2hr, netD_hr, netD_lr = prepare_nets(mode=opt.mode,
                                                            lr_image_size=(opt.crop_size, opt.crop_size),
                                                            hr_image_size=(sf * opt.crop_size, sf * opt.crop_size),
                                                            lr_image_channels=opt.lr_image_channels,
                                                            hr_image_channels=opt.hr_image_channels,
                                                            gen_baseFilters=opt.gen_baseFilters,
                                                            gen_numResBlocks=opt.gen_numResBlocks,
                                                            disc_baseFilters=opt.disc_baseFilters, 
                                                            disc_numInterBlocks=opt.disc_numInterBlocks)
    netG_hr2lr, netG_lr2hr, netD_hr, netD_lr = netG_hr2lr.to(device), netG_lr2hr.to(device), netD_hr.to(device), netD_lr.to(device)
    
    # Prepare optimizers
    optimizer_G = torch.optim.Adam(itertools.chain(netG_hr2lr.parameters(), netG_lr2hr.parameters()), lr=opt.gen_lr, betas=(0.5, 0.999))
    optimizer_D_hr = torch.optim.Adam(netD_hr.parameters(), lr=opt.disc_lr, betas=(0.5, 0.999))
    optimizer_D_lr = torch.optim.Adam(netD_lr.parameters(), lr=opt.disc_lr, betas=(0.5, 0.999))
    
    # Prepare schedulers
    lr_scheduler_G = torch.optim.lr_scheduler.LambdaLR(optimizer_G, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    lr_scheduler_D_hr = torch.optim.lr_scheduler.LambdaLR(optimizer_D_hr, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    lr_scheduler_D_lr = torch.optim.lr_scheduler.LambdaLR(optimizer_D_lr, lr_lambda=LambdaLR(opt.n_epochs, 0, opt.decay_epoch).step)
    
    # Prepare autocast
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
    
        netG_hr2lr.load_state_dict(checkpoint['netG_hr2lr_state_dict'])
        netG_lr2hr.load_state_dict(checkpoint['netG_lr2hr_state_dict'])
        netD_hr.load_state_dict(checkpoint['netD_hr_state_dict'])
        netD_lr.load_state_dict(checkpoint['netD_lr_state_dict'])
    
        optimizer_G.load_state_dict(checkpoint['optimizer_G_state_dict'])
        optimizer_D_hr.load_state_dict(checkpoint['optimizer_D_hr_state_dict'])
        optimizer_D_lr.load_state_dict(checkpoint['optimizer_D_lr_state_dict'])
    
        lr_scheduler_G.load_state_dict(checkpoint['lr_scheduler_G_state_dict'])
        lr_scheduler_D_hr.load_state_dict(checkpoint['lr_scheduler_D_hr_state_dict'])
        lr_scheduler_D_lr.load_state_dict(checkpoint['lr_scheduler_D_lr_state_dict'])
        
        scaler.load_state_dict(checkpoint['scaler_state_dict'])
        
        epoch = checkpoint['epoch']  # Update starting epoch
        
        print(f"Checkpoint loaded. Resuming from epoch {epoch}")
    else:
        print("No checkpoint resumed. Starting training from scratch.")
    
    
    # Prepare losses
    criterion_GAN = torch.nn.MSELoss()
    criterion_cycle = torch.nn.L1Loss()
    criterion_identity =  torch.nn.L1Loss()
    
    # Prepare replay buffers
    fake_hr_buffer = ReplayBuffer()
    fake_lr_buffer = ReplayBuffer()   
    
    global_index = 1
    for epoch in range(epoch, opt.n_epochs):
        for i,  (real_lr, real_hr) in enumerate(train_dataloader):
            
            real_hr = real_hr.to(dtype=torch.float32, device=device).unsqueeze(1)
            real_lr = real_lr.to(dtype=torch.float32, device=device).unsqueeze(1)
            real_hr = real_hr/255.0
            real_lr = real_lr/255.0
            # print(real_hr.dtype)
            # print(real_lr.dtype)
            
            # print(real_hr.shape)
            # print(real_lr.shape)
            # print(real_hr.max())
            # print(real_hr.min())
            # print(real_lr.max())
            # print(real_lr.min())
            # import matplotlib.pyplot as plt
            # plt.imshow(real_hr[0, 0, :, :].detach().cpu(), cmap="gray")
            # plt.show()
            # plt.imshow(real_lr[0, 0, :, :].detach().cpu(), cmap="gray")
            # plt.show()
            
            
            real_label = 1
            fake_label = 0
            target_real = torch.full((real_lr.size(0),), real_label, dtype=torch.float, device=device)
            target_fake = torch.full((real_lr.size(0),), fake_label, dtype=torch.float, device=device)
        
            
            # ====== Train generators ======
            optimizer_G.zero_grad()
            with autocast(device.type):
                # GAN loss
                fake_lr = netG_hr2lr(real_hr) # HR --> LRg
                pred_fake = netD_lr(fake_lr) # LRg --> real
                loss_GAN_hr2lr = criterion_GAN(pred_fake, target_real)
        
                fake_hr = netG_lr2hr(real_lr) # LR --> HRg
                pred_fake = netD_hr(fake_hr) # HRg --> real
                loss_GAN_lr2hr = criterion_GAN(pred_fake, target_real)
    
                # Cycle loss
                recovered_hr = netG_lr2hr(fake_lr) # LRg --> HRg
                loss_cycle_hrlrhr = criterion_cycle(recovered_hr, real_hr) * opt.w_cycle_loss
        
                recovered_lr = netG_hr2lr(fake_hr) # HRg --> LRg
                loss_cycle_lrhrlr = criterion_cycle(recovered_lr, real_lr) * opt.w_cycle_loss
                
                
                loss_identity = 0.0
                if float(opt.w_identity_loss) > 0.0:
                    real_hr_to_real_lr = torch.nn.functional.interpolate(real_hr, size=(real_lr.shape[-2], real_lr.shape[-1]), mode='bicubic')
                    real_lr_to_gen_hr = netG_lr2hr(real_hr_to_real_lr)
                    real_lr_to_gen_hr_to_gen_lr = torch.nn.functional.interpolate(real_lr_to_gen_hr, size=(real_lr.shape[-2], real_lr.shape[-1]), mode='bicubic')
                    loss_identity = (criterion_identity(real_lr_to_gen_hr_to_gen_lr, real_hr_to_real_lr)) * opt.w_identity_loss

                    # loss_identity = (criterion_identity(torch.nn.functional.interpolate(fake_hr, size=(real_lr.shape[-2], real_lr.shape[-1]), mode='nearest'), real_lr)) * opt.w_identity_loss

                # loss_identity = (criterion_identity(fake_lr, real_lr) +
                #                  criterion_identity(fake_hr, real_hr)) * 1.0
                # loss_identity = (criterion_identity(torch.nn.functional.interpolate(fake_hr, size=(real_lr.shape[-2], real_lr.shape[-1]), mode='nearest'), real_lr)) * 10.0
                # loss_identity = (criterion_identity(torch.nn.functional.interpolate(recovered_hr, size=(real_lr.shape[-2], real_lr.shape[-1]), mode='nearest'), real_lr)) * 10.0
                
                loss_G = (loss_GAN_hr2lr + loss_GAN_lr2hr) * 1 + loss_cycle_hrlrhr + loss_cycle_lrhrlr + loss_identity
    
            scaler.scale(loss_G).backward()
            if i % 1 == 0:
                scaler.step(optimizer_G)
                scaler.update()
            
            # ====== Train discriminatos ====== 
            # netD_hr
            optimizer_D_hr.zero_grad()
            with autocast(device.type):
                # GAN loss
                pred_real = netD_hr(real_hr) # HR --> real
                loss_D_real = criterion_GAN(pred_real, target_real)
        
                fake_hr = fake_hr_buffer.push_and_pop(fake_hr)
                pred_fake = netD_hr(fake_hr.detach()) # HRg --> fake
                loss_D_fake = criterion_GAN(pred_fake, target_fake)
        
                loss_D_hr = (loss_D_real + loss_D_fake) * 0.5
                
            scaler.scale(loss_D_hr).backward()
            if i % 1 == 0:
                scaler.step(optimizer_D_hr)
                scaler.update()
            
            # netD_lr
            optimizer_D_lr.zero_grad()
            with autocast(device.type):
                # GAN loss
                pred_real = netD_lr(real_lr) # LR --> real
                loss_D_real = criterion_GAN(pred_real, target_real)
                
                fake_lr = fake_lr_buffer.push_and_pop(fake_lr)
                pred_fake = netD_lr(fake_lr.detach()) # LRg --> fake
                loss_D_fake = criterion_GAN(pred_fake, target_fake)
        
                loss_D_lr = (loss_D_real + loss_D_fake) * 0.5
    
            scaler.scale(loss_D_lr).backward()
            if i % 1 == 0:
                scaler.step(optimizer_D_lr)
                scaler.update()
            
            if global_index % opt.test_rate == 0:
                torch.cuda.empty_cache()
                for j, (test_real_lr, test_real_hr) in enumerate(test_dataloader):
                    test_real_hr = test_real_hr.to(dtype=torch.float32, device=device).unsqueeze(1)
                    test_real_lr = test_real_lr.to(dtype=torch.float32, device=device).unsqueeze(1)
                    test_real_hr = test_real_hr/255.0
                    test_real_lr = test_real_lr/255.0
                    
                    prepare_test(netG=netG_lr2hr, 
                                 real_lr=test_real_lr, 
                                 real_hr=test_real_hr, 
                                 dir_save_output=directories["test_dir"], 
                                 global_index=f"Iter_{global_index}_Epoch_{epoch+1}_TestBatch_{j+1}", 
                                 writer=None)
                    break
            global_index += 1
            
            # Prepare logging
            lr_G = optimizer_G.param_groups[0]['lr']
            lr_D_hr = optimizer_D_hr.param_groups[0]['lr']
            lr_D_lr = optimizer_D_lr.param_groups[0]['lr']
        
            sys.stdout.write(
                "\r[Iterations %d], " 
                "[Epoch %d/%d], [Batch %d/%d], "
                "[loss_G: %.6f], [loss_G_GAN: %.6f], [loss_G_cycle_hrlrhr: %.6f], [loss_G_cycle_lrhrlr: %.6f], "
                "[loss_D_hr: %.6f], [loss_D_lr: %.6f], "
                "[lr_G: %.6e], [lr_D_hr: %.6e], [lr_D_lr: %.6e]" %
                (
                    global_index, 
                    epoch + 1, opt.n_epochs,
                    i + 1, len(train_dataloader),
                    loss_G.item(), (loss_GAN_hr2lr + loss_GAN_lr2hr).item(), loss_cycle_hrlrhr.item(), loss_cycle_lrhrlr.item(),
                    loss_D_hr.item(), loss_D_lr.item(),
                    lr_G, lr_D_hr, lr_D_lr
                )
            )
    
        # Update learning rates
        lr_scheduler_G.step()
        lr_scheduler_D_hr.step()
        lr_scheduler_D_lr.step()
        
        # Save models checkpoints
        checkpoint_epoch = epoch + 1
        checkpoint_path = os.path.join(directories["checkpoints_dir"], '{}.pt'.format(checkpoint_epoch))
        torch.save({'epoch': checkpoint_epoch,
                    
                    'netG_hr2lr_state_dict': netG_hr2lr.state_dict(),
                    'netG_lr2hr_state_dict': netG_lr2hr.state_dict(),
                    'netD_hr_state_dict': netD_hr.state_dict(),
                    'netD_lr_state_dict': netD_lr.state_dict(),
                    
                    'optimizer_G_state_dict': optimizer_G.state_dict(),
                    'optimizer_D_hr_state_dict': optimizer_D_hr.state_dict(),
                    'optimizer_D_lr_state_dict': optimizer_D_lr.state_dict(),
    
                    'lr_scheduler_G_state_dict': lr_scheduler_G.state_dict(),
                    'lr_scheduler_D_hr_state_dict': lr_scheduler_D_hr.state_dict(),
                    'lr_scheduler_D_lr_state_dict': lr_scheduler_D_lr.state_dict(),
                    
                    'scaler_state_dict': scaler.state_dict(),
                    
                    'opt': vars(opt)
                    }, checkpoint_path)

#%% inference
@torch.no_grad()
def inference(opt, directories):
    torch.cuda.empty_cache()
    
    # Prepare seed
    prepare_seed(opt.seed)
    
    # Prepare device
    device = prepare_device(use_cuda=opt.use_cuda, gpu_index=opt.gpu_index)
    
    # Prepare sf (for generator, dataset resizing and container)
    
    # Prepare data
    image_full = read_image(opt.inference_image_full_path)
    image_full, sf, adjusted_lr_voxel_size = adjust_lr_voxel_size(image_3d_lr=image_full, voxel_size_lr=opt.voxel_size_lr, voxel_size_hr=opt.voxel_size_hr)
    
    if opt.inference_plane == 'yz':
        image_full_resized = resize(image_full, (image_full.shape[0] * sf, image_full.shape[1], image_full.shape[2]), anti_aliasing=True, preserve_range=True)
        num_slices = image_full_resized.shape[0]
    elif opt.inference_plane == 'xz':
        image_full_resized = resize(image_full, (image_full.shape[0], image_full.shape[1] * sf, image_full.shape[2]), anti_aliasing=True, preserve_range=True)
        num_slices = image_full_resized.shape[1]
    elif opt.inference_plane == 'xy':
        image_full_resized = resize(image_full, (image_full.shape[0], image_full.shape[1], image_full.shape[2] * sf), anti_aliasing=True, preserve_range=True)
        num_slices = image_full_resized.shape[2]
    
    output_shape = (int(image_full.shape[0] * sf), int(image_full.shape[1] * sf), int(image_full.shape[2] * sf))
    output = np.zeros(output_shape, dtype=np.uint8)
    

    # This is needed for intialisation of the generator
    if opt.inference_plane == 'yz':
        crop_size_full = (image_full.shape[1], image_full.shape[2])
        crop_size_roi = (image_full.shape[1] * sf, image_full.shape[2] * sf)

    elif opt.inference_plane == 'xz':
        crop_size_full = (image_full.shape[0], image_full.shape[2])
        crop_size_roi = (image_full.shape[0] * sf, image_full.shape[2] * sf)
    elif opt.inference_plane == 'xy':
        crop_size_full = (image_full.shape[0], image_full.shape[1])
        crop_size_roi = (image_full.shape[0] * sf, image_full.shape[1] * sf)
    
    # Prepare nets
    netG_lr2hr = prepare_nets(mode=opt.mode,
                             lr_image_size=crop_size_full,
                             hr_image_size=crop_size_roi,
                             lr_image_channels=opt.lr_image_channels,
                             hr_image_channels=opt.hr_image_channels,
                             gen_baseFilters=opt.gen_baseFilters,
                             gen_numResBlocks=opt.gen_numResBlocks,
                             disc_baseFilters=None, 
                             disc_numInterBlocks=None)
    netG_lr2hr = netG_lr2hr.to(device)
    checkpoint = torch.load(opt.inference_checkpoint_path, map_location=device, weights_only=True)
    netG_lr2hr.load_state_dict(checkpoint['netG_lr2hr_state_dict'])
    netG_lr2hr.eval()
    
    bar_length = 40  # Length of progress bar
    processed_elements = 0
    for i in range(num_slices):
        if opt.inference_plane == 'yz':
            im = image_full_resized[i, :, :]  # shape (Y, X)
        elif opt.inference_plane == 'xz':
            im = image_full_resized[:, i, :]  # shape (Z, X)
        elif opt.inference_plane == 'xy':
            im = image_full_resized[:, :, i]  # shape (Y, X)
        
        im = torch.from_numpy(im)
        im = im.to(dtype=torch.float32, device=device).unsqueeze(0).unsqueeze(0) # [1, 1, H, W] in range [0, 1]
        im = im/255.0 # no need as resize make image in range 0, 1 unless preserve_range=True in resize
        out = netG_lr2hr(im)
        out = out.clamp(0, 1).squeeze().cpu().numpy()
        out = (out * 255.0).astype(np.uint8)
        
        if opt.inference_plane == 'yz':
            output[i, :, :] = out
        elif opt.inference_plane == 'xz':
            output[:, i, :] = out
        elif opt.inference_plane == 'xy':
            output[:, :, i] = out
        
        # Calculate progress
        processed_elements = processed_elements + 1
        progress = processed_elements / num_slices
        block = int(round(bar_length * progress))
        progress_bar = f"\r[{'=' * block}{' ' * (bar_length - block)}] {processed_elements}/{num_slices} ({progress * 100:.2f}%)"
        sys.stdout.write(progress_bar)
        sys.stdout.flush()
        
        
    sys.stdout.write("\n")  # Move to the next line after completion
    
    # Save output
    output_path = os.path.join(directories["inference_out_dir"], f"{opt.inference_out_name}_{opt.inference_plane}.h5")
    with h5py.File(output_path, "w") as f:
        f.create_dataset("data", data=output, compression="gzip")
    
    output_path = os.path.join(directories["inference_out_dir"], f"{opt.inference_out_name}_{opt.inference_plane}.tif")
    imsave(output_path, output, plugin='tifffile', imagej=True, check_contrast=False)
    
    del output, netG_lr2hr, image_full_resized, checkpoint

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
    parser.add_argument('--create_training_testing_dataset', type=bool, default=True, help='starting epoch') 
    parser.add_argument('--path_image_lr', type=str, default="cropped_volume_FULL.h5", help='starting epoch') 
    parser.add_argument('--path_image_hr', type=str, default="cropped_volume_ROI.h5", help='starting epoch') 
    parser.add_argument('--voxel_size_lr', type=float, default=10, help='starting epoch') 
    parser.add_argument('--voxel_size_hr', type=float, default=2.4, help='starting epoch') 
    parser.add_argument('--crop_size', type=int, default=64, help='starting epoch') 
    parser.add_argument('--num_crops', type=int, default=2600, help='starting epoch') 
    parser.add_argument('--test_ratio', type=float, default=0.1, help='starting epoch') 
    parser.add_argument('--train_batch_size', type=int, default=4, help='starting epoch') 
    parser.add_argument('--test_batch_size', type=int, default=4, help='starting epoch')
    # Parameters --> Prepare nets
    parser.add_argument('--lr_image_channels', type=int, default=1, help='starting epoch')
    parser.add_argument('--hr_image_channels', type=int, default=1, help='starting epoch')
    parser.add_argument('--gen_baseFilters', type=int, default=64, help='starting epoch')
    parser.add_argument('--gen_numResBlocks', type=int, default=6, help='starting epoch')
    parser.add_argument('--disc_baseFilters', type=int, default=64, help='starting epoch')
    parser.add_argument('--disc_numInterBlocks', type=int, default=2, help='starting epoch')
    # Parameters --> Prepare optimizers
    parser.add_argument('--gen_lr', type=float, default=0.00005, help='starting epoch')
    parser.add_argument('--disc_lr', type=float, default=0.00005, help='starting epoch')
    parser.add_argument('--decay_epoch', type=int, default=20, help='starting epoch')
    # Parameters --> Prepare checkpoint resume
    parser.add_argument('--resume_latest_epoch', type=bool, default=False, help='starting epoch')
    parser.add_argument('--resume_checkpoint_epoch', type=int, default=None, help='starting epoch')    
    # Parameters --> training
    parser.add_argument('--n_epochs', type=int, default=100, help='starting epoch')
    parser.add_argument('--w_cycle_loss', type=float, default=8.0, help='starting epoch')
    parser.add_argument('--w_identity_loss', type=float, default=0, help='starting epoch')
    parser.add_argument('--test_rate', type=int, default=1000, help='starting epoch')
    # Parameters --> inference
    parser.add_argument('--inference_checkpoint_epoch', type=int, default=100, help='Directory to save model checkpoints')
    parser.add_argument('--inference_image_full_path', type=str, default="./cropped_volume_FULL.h5", help='Directory to save model checkpoints')
    parser.add_argument('--inference_out_name', type=str, default="3D_SR", help='Directory to save model checkpoints')
    
    opt = parser.parse_args()

    root_dir = "./"
    directories = {
        "checkpoints_dir":os.path.join(root_dir, "checkpoints", "Stage1"),
        "train_hr_dir": os.path.join(root_dir, "Train", "Stage1", "hr"),
        "train_lr_dir": os.path.join(root_dir, "Train", "Stage1", "lr"),
        "test_dir": os.path.join(root_dir, "Test", "Stage1"),
    
        "inference_out_dir": os.path.join(root_dir, "Inference", "Stage1"),
        }

    for directory in directories.values():
        os.makedirs(directory, exist_ok=True)

    if opt.mode.lower() == "train":
        train(opt, directories)
    
    elif opt.mode.lower() == "inference":

        if opt.inference_checkpoint_epoch is None:
            checkpoint_list, _= get_sorted_list_slices_paths(directories["checkpoints_dir"], extension='.pt', return_slice_num=True)
            if checkpoint_list:
                inference_checkpoint_path = checkpoint_list[-1]
                inference_checkpoint_path = os.path.join(inference_checkpoint_path)
            else:
                raise ValueError("No checkpoint files found in the specified directory.")
        else:
            inference_checkpoint_path = os.path.join(directories["checkpoints_dir"], str(opt.inference_checkpoint_epoch) + '.pt')
    
        opt.inference_checkpoint_path = inference_checkpoint_path
        print(f"This checkpoint will be used for inference: {opt.inference_checkpoint_path}")
        
        opt.inference_plane = "yz"
        print(f"Starting inference for the {opt.inference_plane} plane ...")
        inference(opt, directories)
        
        opt.inference_plane = "xz"
        print(f"Starting inference for the {opt.inference_plane} plane ...")
        inference(opt, directories)
    
    else:
        raise ValueError(f"Invalid mode: {opt.mode}. Expected 'train' or 'inference'.")

