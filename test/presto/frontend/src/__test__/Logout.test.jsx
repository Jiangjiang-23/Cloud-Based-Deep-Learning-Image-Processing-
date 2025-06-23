import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Logout from '../component/Logout';
import { describe, it, expect, vi } from 'vitest';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import '@testing-library/jest-dom';

// Mock axios and useNavigate
vi.mock('axios');
vi.mock('react-router-dom', () => ({
  useNavigate: vi.fn(),
}));

describe('Logout Component', () => {
  it('renders Logout button correctly', () => {
    const mockSetToken = vi.fn();
    const token = 'mockToken';

    render(<Logout token={token} setToken={mockSetToken} />);

    const logoutButton = screen.getByRole('button', { name: /logout/i });
    expect(logoutButton).toBeInTheDocument();
  });

  it('handles successful logout correctly', async () => {
    const mockSetToken = vi.fn();
    const token = 'mockToken';
    const mockNavigate = vi.fn();
    useNavigate.mockReturnValue(mockNavigate);

    axios.post.mockResolvedValueOnce({ data: { message: 'Logged out successfully' } });

    // Mock localStorage.removeItem
    const removeItemMock = vi.spyOn(Storage.prototype, 'removeItem');

    render(<Logout token={token} setToken={mockSetToken} />);
    const logoutButton = screen.getByRole('button', { name: /logout/i });
    fireEvent.click(logoutButton);

    expect(axios.post).toHaveBeenCalledWith(
      'http://localhost:5005/admin/auth/logout',
      {},
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    await waitFor(() => {
      // Confirm token is removed from localStorage
      expect(removeItemMock).toHaveBeenCalledWith('token');
      // Confirm setToken is called with null
      expect(mockSetToken).toHaveBeenCalledWith(null);
      // Confirm navigation to login page
      expect(mockNavigate).toHaveBeenCalledWith('/login');
    });
  });
});
