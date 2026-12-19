import os
import numpy as np
from PIL import Image

def create_pixel_texture(path, color, noise_level=0.1):
    # Create a small 32x32 pixel texture
    size = 32
    base_color = np.array(color)
    noise = np.random.normal(0, noise_level, (size, size, 3))
    texture_data = (base_color + noise).clip(0, 255).astype(np.uint8)
    
    img = Image.fromarray(texture_data, 'RGB')
    # Downscale to look like pixel art
    img = img.resize((16, 16), Image.NEAREST)
    img.save(path)

def main():
    os.makedirs('textures', exist_ok=True)
    
    # Generate some textures
    # Grass
    create_pixel_texture('textures/grass.png', (50, 100, 50), 10)
    # Wood/Bridge
    create_pixel_texture('textures/wood.png', (100, 70, 40), 5)
    # Stone/River
    create_pixel_texture('textures/stone.png', (100, 100, 120), 15)
    
    print("Textures generated in /textures folder.")

if __name__ == "__main__":
    main()
