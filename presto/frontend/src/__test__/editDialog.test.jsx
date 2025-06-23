import { render, screen, fireEvent } from '@testing-library/react';
import EditDialog from '../component/editDialog';
import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';

describe('EditDialog Component', () => {
  const mockPresentation = {
    id: 1,
    title: 'Initial Title',
    description: 'Initial Description',
  };

  const mockOnClose = vi.fn();
  const mockUpdatePresentation = vi.fn();

  beforeEach(() => {
    // Clear all mock function calls
    vi.clearAllMocks();
  });

  it('renders correctly when open', () => {
    render(
      <EditDialog
        presentation={mockPresentation}
        open={true}
        onClose={mockOnClose}
        updatePresentation={mockUpdatePresentation}
      />
    );

    // Check dialog title
    expect(screen.getByText('Edit Presentation')).toBeInTheDocument();

    // Check title input
    expect(screen.getByLabelText(/Title \(displays up to 5 words\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Title \(displays up to 5 words\)/i)).toHaveValue('Initial Title');

    // Check description input
    expect(screen.getByLabelText(/Description \(displays up to 10 words\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Description \(displays up to 10 words\)/i)).toHaveValue('Initial Description');

    // Check buttons
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
  });

  it('does not render when open is false', () => {
    render(
      <EditDialog
        presentation={mockPresentation}
        open={false}
        onClose={mockOnClose}
        updatePresentation={mockUpdatePresentation}
      />
    );

    // Check that dialog title is not in the document
    expect(screen.queryByText('Edit Presentation')).not.toBeInTheDocument();

    // Check that inputs are not in the document
    expect(screen.queryByLabelText(/Title \(displays up to 5 words\)/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Description \(displays up to 10 words\)/i)).not.toBeInTheDocument();

    // Check that buttons are not in the document
    expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save/i })).not.toBeInTheDocument();
  });

  it('allows user to change title and description', () => {
    render(
      <EditDialog
        presentation={mockPresentation}
        open={true}
        onClose={mockOnClose}
        updatePresentation={mockUpdatePresentation}
      />
    );

    const titleInput = screen.getByLabelText(/Title \(displays up to 5 words\)/i);
    const descriptionInput = screen.getByLabelText(/Description \(displays up to 10 words\)/i);

    // Change title
    fireEvent.change(titleInput, { target: { value: 'Updated Title' } });
    expect(titleInput).toHaveValue('Updated Title');

    // Change description
    fireEvent.change(descriptionInput, { target: { value: 'Updated Description' } });
    expect(descriptionInput).toHaveValue('Updated Description');
  });

  it('calls updatePresentation and onClose when Save is clicked', () => {
    render(
      <EditDialog
        presentation={mockPresentation}
        open={true}
        onClose={mockOnClose}
        updatePresentation={mockUpdatePresentation}
      />
    );

    const saveButton = screen.getByRole('button', { name: /save/i });
    const titleInput = screen.getByLabelText(/Title \(displays up to 5 words\)/i);
    const descriptionInput = screen.getByLabelText(/Description \(displays up to 10 words\)/i);

    // Modify title and description
    fireEvent.change(titleInput, { target: { value: 'Updated Title' } });
    fireEvent.change(descriptionInput, { target: { value: 'Updated Description' } });

    // Click the Save button
    fireEvent.click(saveButton);

    // Verify updatePresentation is called once with the correct data
    expect(mockUpdatePresentation).toHaveBeenCalledTimes(1);
    expect(mockUpdatePresentation).toHaveBeenCalledWith({
      ...mockPresentation,
      title: 'Updated Title',
      description: 'Updated Description',
    });

    // Verify onClose is called once
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Cancel is clicked without updating', () => {
    render(
      <EditDialog
        presentation={mockPresentation}
        open={true}
        onClose={mockOnClose}
        updatePresentation={mockUpdatePresentation}
      />
    );

    const cancelButton = screen.getByRole('button', { name: /cancel/i });

    // Click the Cancel button
    fireEvent.click(cancelButton);

    // Verify updatePresentation is not called
    expect(mockUpdatePresentation).not.toHaveBeenCalled();

    // Verify onClose is called once
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
