import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VehicleMediaGallery } from '@/components/vehicles/VehicleMediaGallery';

describe('VehicleMediaGallery Component', () => {
  it('renders Exterior, Interior, and Video tabs and switches to titled video cards', () => {
    render(
      <VehicleMediaGallery
        title="2023 KIA Rio Sport"
        status="available"
        exteriorImages={['https://images.unsplash.com/photo-1503376780353-7e6692767b70']}
        interiorImages={['https://images.unsplash.com/photo-1549317661-bd32c8ce0db2']}
        videos={[
          {
            title: 'Walkaround 360',
            url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
          },
          {
            title: 'Engine Bay & Tyres',
            url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
          },
        ]}
      />
    );

    expect(screen.getByText('Exterior (1)')).toBeInTheDocument();
    expect(screen.getByText('Interior (1)')).toBeInTheDocument();
    expect(screen.getByText('Video (2)')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Video (2)'));
    expect(screen.getByText('Walkaround 360')).toBeInTheDocument();
    expect(screen.getByText('Engine Bay & Tyres')).toBeInTheDocument();
  });
});
