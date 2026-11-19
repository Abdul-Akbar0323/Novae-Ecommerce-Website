import json
import os

# Paths
catalogue_path = './NOVAE/backend/src/catalogue.json'
images_dir = './NOVAE/frontend/public/images/Products1'

# Get images
images = [f'/images/Products1/{f}' for f in os.listdir(images_dir)]
num_images = len(images)

# Load catalogue
with open(catalogue_path, 'r') as f:
    data = json.load(f)

# Update images
for i, product in enumerate(data['products']):
    # Map sequentially and cycle
    image = images[i % num_images]
    product['images'] = [image]

# Save catalogue
with open(catalogue_path, 'w') as f:
    json.dump(data, f, indent=2)
