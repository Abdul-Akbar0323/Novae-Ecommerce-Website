# NOVAÉ Admin Dashboard - Complete Guide

## Overview

Your NOVAÉ e-commerce platform now has a **fully functional, production-ready admin dashboard** with comprehensive management capabilities.

## ✅ What's Already Built

### Backend (100% Complete)
All backend APIs are **fully implemented and secured** in `backend/src/modules/administration.ts`:

1. **Dashboard Analytics** - `/admin/dashboard`
2. **Product Management** - `/admin/products`
3. **Category Management** - `/admin/categories`
4. **Collection Management** - `/admin/collections`
5. **Order Management** - `/admin/orders`
6. **Customer Management** - `/admin/customers`
7. **Inventory Management** - `/admin/inventory`
8. **Image Upload** - `/admin/uploads`
9. **Coupon Management** - `/admin/coupons`
10. **Review Management** - `/admin/reviews`
11. **Contact Messages** - `/admin/contacts`
12. **Audit Logs** - `/admin/audit`
13. **Website Content** - `/admin/site-content`

### Security Features (All Implemented)
- ✅ Role-Based Access Control (RBAC)
- ✅ HTTP-only secure cookies
- ✅ CSRF protection
- ✅ Rate limiting
- ✅ Password hashing with bcrypt
- ✅ Session management
- ✅ Admin middleware on all endpoints
- ✅ Audit logging for all actions
- ✅ Input validation with Zod
- ✅ Image upload validation

### Frontend Admin Interfaces

#### Option 1: `/admin` (Original - Fully Functional)
**Location:** `frontend/src/pages/Admin.tsx` (1291 lines)

**Features:**
- Complete product CRUD operations
- Category and collection management
- Order management with status updates
- Customer listing and search
- Inventory tracking and adjustments
- Website content editor (hero slides, FAQ, about page, etc.)
- Coupon management
- Review moderation
- Contact message management
- Audit log viewer
- Image upload system

**UI Style:** Tab-based navigation, compact interface

#### Option 2: `/admin-new` (New Modern UI)
**Location:** `frontend/src/pages/CompleteAdmin.tsx`

**Features:**
- Modern sidebar navigation
- Professional dashboard with charts
- Enhanced statistics cards
- Better visual hierarchy
- Responsive design
- All backend APIs connected

**UI Style:** Sidebar navigation, modern card-based layout

## 🚀 Setup Instructions

### 1. Create Admin Account

Run this command to create your first admin account:

```bash
cd NOVAE/backend

# Set environment variables
export ADMIN_EMAIL="admin@yourdomain.com"
export ADMIN_NAME="Administrator"
export ADMIN_PASSWORD="YourSecurePassword123!"

# Create admin account
npm run admin
```

**Important:** 
- Use a strong password (min 12 characters)
- The password is hashed with bcrypt before storage
- Remove `ADMIN_PASSWORD` from environment after creation
- This script prevents duplicate admin creation

### 2. Start the Application

```bash
# Terminal 1 - Start Backend
cd NOVAE/backend
npm run dev

# Terminal 2 - Start Frontend
cd NOVAE/frontend
npm run dev
```

### 3. Access Admin Dashboard

**Option A - Original Admin:**
```
http://localhost:5173/admin
```

**Option B - New Modern Admin:**
```
http://localhost:5173/admin-new
```

**Login with your admin credentials created in step 1**

## 📊 Admin Dashboard Features

### Dashboard Overview
- **Total Revenue** - Real-time revenue from paid orders
- **Total Orders** - Count of all customer orders
- **Total Products** - Number of products in catalog
- **Total Customers** - Registered customer count
- **Pending Orders** - Orders awaiting processing
- **Low Stock Alert** - Products with stock ≤5 units
- **Monthly Sales Chart** - Last 12 months performance
- **Best Selling Products** - Top 5 by quantity sold
- **Recent Orders** - Latest order activity
- **Recent Customers** - New registrations

### Product Management
**Create, Edit, Delete Products:**
- Product name, slug, ID
- Category assignment
- Multiple image upload
- Price management (regular & sale)
- Product descriptions (short & full)
- Colors (name + hex code)
- Sizes (S, M, L, XL, XXL, etc.)
- Specifications
- Collections assignment
- Active/inactive toggle
- Featured, bestseller, new arrival flags
- Badge assignment

**Features:**
- Search products
- Sort by name, price, date, stock
- Filter active/inactive
- Archive products (soft delete)

### Category & Collection Management
- Create categories for product organization
- Edit a category, choose **Upload Image**, and preview its uploaded image before saving
- Replace a category image or remove it; saved changes are loaded from the database by the storefront
- New category IDs are generated from the category name, with a suffix when needed to avoid collisions
- Categories assigned to products cannot be deleted until those products are reassigned
- Uploaded files are stored in the Docker `uploads` volume and survive container restarts
- Add descriptions
- Delete categories (with product check)
- Manage collections
- Assign products to multiple collections

### Order Management
**View and Manage All Orders:**
- Order number, customer, status
- Order items with details
- Payment status tracking
- Order status workflow:
  - Placed → Confirmed → Shipped → Delivered
  - Can cancel before shipping
- Add tracking numbers
- Process refunds (COD only)
- Order history log
- Search by order number
- Filter by status

**Status Transitions (Enforced):**
- `placed` → `confirmed` or `cancelled`
- `confirmed` → `shipped` or `cancelled`
- `shipped` → `delivered`
- Cannot cancel paid orders without refund

### Customer Management
- View all registered customers
- Search by email
- View customer details
- Registration dates
- Order history per customer
- **Note:** Passwords are never exposed

### Inventory Management
**Track and Adjust Stock:**
- View variant stock levels
- Adjust inventory (add/remove)
- Stock movement history
- Reason tracking for adjustments
- Low stock alerts
- Variant-level management

**How it works:**
- Products have variants (color + size combinations)
- Each variant tracks stock independently
- Stock adjustments are logged
- Orders automatically decrement stock
- Cancellations restore stock

### Image Upload & Media
**Secure Image Management:**
- Upload PNG, JPEG, WebP
- 5MB max file size
- Automatic file type validation
- Unique filename generation (UUID)
- Stored in `uploads/` directory
- Served via `/images/uploads/`
- Used for products, categories, content

**Security:**
- Binary content validation
- File type verification
- No path traversal
- Audit logging

### Website Content Management
**Customize Without Code:**

**Homepage:**
- Hero slides (image, headline, CTA)
- Marquee text
- Featured products
- Category sections
- Newsletter section

**About Page:**
- Hero image and text
- Philosophy section
- Company values
- Statistics
- Sustainability content

**FAQ Page:**
- Categories and questions
- Dynamic Q&A management

**Contact Page:**
- Email addresses
- Phone number
- Physical address
- Business hours

**Other Pages:**
- Shop page text
- Cart page content
- Checkout steps
- Product page labels

### Coupon Management
**Create Discount Codes:**
- Coupon code (e.g., SUMMER20)
- Discount percentage (1-100%)
- Minimum order amount
- Maximum uses limit
- Expiration date/time
- Active/inactive toggle
- Usage tracking

### Review Management
**Moderate Customer Reviews:**
- View all product reviews
- Approve or reject reviews
- Delete inappropriate content
- See rating, title, content
- Verified purchase indicator

### Contact Messages
**Handle Customer Inquiries:**
- View contact form submissions
- Mark status (new, in-progress, closed)
- Customer name, email, subject
- Message content
- Submission date
- Delete processed messages

### Analytics & Reports
**Current Data Available:**
- Monthly sales (last 12 months)
- Yearly sales history
- Sales performance (MoM % change)
- Revenue analytics
- Best selling products
- Order statistics
- Customer growth

**Available in dashboard endpoint**

### Activity Logs (Audit Trail)
**Track All Admin Actions:**
- Actor (which admin)
- Action type (e.g., product.save)
- Target (affected resource ID)
- Timestamp

**Logged Actions:**
- Product create/update/archive
- Image uploads
- Variant changes
- Inventory adjustments
- Order status updates
- Refund processing
- Category/collection changes
- Coupon create/delete
- Review moderation
- Contact message updates

## 🔒 Security Best Practices

### Already Implemented
1. **Admin Middleware:** Every `/admin/*` endpoint requires authenticated admin
2. **CSRF Protection:** Token validation on state-changing requests
3. **Rate Limiting:** 500 requests per 15 minutes
4. **Session Expiry:** 30-day sessions
5. **Password Hashing:** bcrypt with salt
6. **Input Validation:** Zod schemas on all inputs
7. **SQL Injection Protection:** Prisma ORM
8. **Image Validation:** Binary content verification

### Recommendations
1. **Use HTTPS in Production:** Set `NODE_ENV=production`
2. **Strong Passwords:** Min 12 characters, mixed case, numbers
3. **Environment Variables:** Never commit `.env` files
4. **Regular Backups:** Database and uploaded images
5. **Monitor Audit Logs:** Review admin activity regularly
6. **Update Dependencies:** Run `npm audit fix` regularly

## 🗄️ Database Schema

### Key Models (Already in Prisma)

**User**
- id, email, name, passwordHash
- role (CUSTOMER | ADMIN)
- verified status

**Product**
- id, slug, name, categoryId
- price, currency, active
- data (JSON for specs, images, etc.)
- Relations: variants, images, reviews

**Variant**
- id, sku, productId
- color, size, stock
- active status

**Order**
- id, orderNumber, userId
- status, paymentStatus, fulfillment
- address and totals (subtotal, discounts, shipping, total)
- Relations: items, history, payments

**Category, Collection**
- id, name, description, images

**Coupon**
- code, percent, minimum
- maxUses, used, expiresAt

**Audit**
- id, actorId, action, target, createdAt

## 🔧 Environment Variables

Required variables in `backend/.env`:

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/novae"

# App
APP_ORIGIN="http://localhost:5173"
NODE_ENV="development"

# Business Rules
SHIPPING_COUNTRIES="United States,Canada,United Kingdom"
STANDARD_SHIPPING_CENTS=30000
FREE_SHIPPING_CENTS=10000

# Admin Creation (remove after first admin created)
ADMIN_EMAIL="admin@yourdomain.com"
ADMIN_NAME="Administrator"
ADMIN_PASSWORD="YourSecurePassword123!"

# Optional
UPLOAD_DIR="uploads"
FRONTEND_DIST="../frontend/dist"
```

## 📝 API Endpoints Reference

### Dashboard
- `GET /admin/dashboard` - Get statistics and analytics

### Products
- `GET /admin/products?q=&sort=&active=` - List products
- `PUT /admin/products/:id` - Create/update product
- `DELETE /admin/products/:id` - Archive product

### Categories
- `GET /admin/categories` - List categories
- `PUT /admin/categories/:id` - Create/update category
- `DELETE /admin/categories/:id` - Delete category

### Collections
- `GET /admin/collections` - List collections
- `PUT /admin/collections/:id` - Create/update collection
- `DELETE /admin/collections/:id` - Delete collection

### Orders
- `GET /admin/orders?q=&status=` - List orders
- `PATCH /admin/orders/:id` - Update order status/tracking
- `POST /admin/orders/:id/refunds` - Request refund
- `PATCH /admin/refunds/:id` - Update refund status

### Customers
- `GET /admin/customers?q=` - Search customers

### Inventory
- `POST /admin/inventory` - Adjust stock
- `GET /admin/inventory?variantId=` - View movements
- `POST /admin/variants` - Create variant
- `PATCH /admin/variants/:id` - Update variant

### Images
- `POST /admin/uploads` - Upload image (binary body)

### Coupons
- `GET /admin/coupons` - List coupons
- `PUT /admin/coupons/:code` - Create/update coupon
- `DELETE /admin/coupons/:code` - Delete coupon

### Reviews
- `GET /admin/reviews` - List reviews
- `PATCH /admin/reviews/:id` - Approve/reject review
- `DELETE /admin/reviews/:id` - Delete review

### Contacts
- `GET /admin/contacts` - List contact messages
- `PATCH /admin/contacts/:id` - Update status
- `DELETE /admin/contacts/:id` - Delete message

### Content
- `GET /admin/site-content` - Get website content
- `PUT /admin/site-content` - Update content

### Audit
- `GET /admin/audit` - View activity logs (last 200)

## 🎨 UI Customization

### Styling
The admin interface uses Tailwind CSS. Key files:
- `frontend/src/pages/Admin.tsx` - Original admin
- `frontend/src/pages/CompleteAdmin.tsx` - New modern UI
- `frontend/src/index.css` - Global styles

### Color Scheme
Current: Blue and gray theme
- Primary: Blue (600)
- Success: Green
- Warning: Yellow
- Danger: Red
- Neutral: Gray

To customize, modify Tailwind classes in the component files.

## 📊 Testing Checklist

### Admin Login
- [ ] Create admin account via npm run admin
- [ ] Login at /admin or /admin-new
- [ ] Verify redirect if not authenticated
- [ ] Test logout functionality

### Products
- [ ] Create new product
- [ ] Upload product images
- [ ] Edit product details
- [ ] Archive product
- [ ] Search products
- [ ] Filter by status

### Orders
- [ ] View order list
- [ ] Update order status
- [ ] Add tracking number
- [ ] Process refund
- [ ] Search orders

### Inventory
- [ ] Adjust stock levels
- [ ] View stock movements
- [ ] Check low stock alerts

### Content
- [ ] Edit homepage hero slide
- [ ] Update FAQ
- [ ] Modify about page
- [ ] Save changes

### Coupons
- [ ] Create coupon code
- [ ] Set expiration
- [ ] Test coupon usage
- [ ] Delete coupon

### Reviews
- [ ] Approve review
- [ ] Delete review

## 🐛 Troubleshooting

### "Access Denied" on Admin Panel
**Solution:** Create admin account first using `npm run admin`

### Images Not Uploading
**Check:**
1. `UPLOAD_DIR` in .env (default: uploads)
2. Directory permissions
3. File size (max 5MB)
4. File type (PNG, JPEG, WebP only)

### Orders Not Updating
**Check:**
1. Valid status transition
2. Payment status (cannot cancel paid orders without refund)
3. Stock availability (for restocking on cancel)

### Dashboard Not Loading
**Check:**
1. Backend is running
2. Database is accessible
3. Browser console for errors
4. Network tab for failed requests

### Sidebar Not Showing
**Clear browser cache** and refresh

## 🚀 Production Deployment

### 1. Backend Deployment
```bash
cd backend
npm run build
npm run db:migrate
NODE_ENV=production npm start
```

### 2. Frontend Build
```bash
cd frontend
npm run build
# Serve dist/ folder via backend or CDN
```

### 3. Environment
- Set `NODE_ENV=production`
- Use HTTPS (required)
- Set secure `APP_ORIGIN`
- Use strong database password
- Enable backup strategy

### 4. Security Checklist
- [ ] HTTPS enabled
- [ ] Strong admin passwords
- [ ] Database backups configured
- [ ] Rate limiting active
- [ ] CORS properly configured
- [ ] No .env in version control
- [ ] Uploads directory secured

## 📚 Additional Resources

### Files to Review
- `backend/src/modules/administration.ts` - All admin APIs
- `backend/src/admin.ts` - Admin account creation script
- `backend/src/app.ts` - Express app with middleware
- `backend/prisma/schema.prisma` - Database schema
- `frontend/src/pages/Admin.tsx` - Original admin UI

### Commands
```bash
# Create admin
npm run admin

# Database operations
npm run db:generate  # Generate Prisma client
npm run db:migrate   # Run migrations
npm run db:seed      # Seed initial data

# Development
npm run dev          # Start with hot reload

# Production
npm run build        # Build backend
npm start            # Start production server
```

## 🎯 Next Steps

1. **Create your admin account** using the setup instructions
2. **Login to admin panel** at /admin or /admin-new
3. **Set up categories** for your clothing store
4. **Create products** with images and variants
5. **Configure coupons** for promotions
6. **Customize website content** via the content editor
7. **Test the complete workflow** from product to order

## 💡 Tips

- Use the **audit logs** to track all changes
- Set up **low stock alerts** for inventory management
- Create **collections** for seasonal products
- Use **featured/bestseller flags** for homepage highlights
- **Test order workflow** thoroughly before going live
- **Backup database** before bulk operations

---

**Your admin dashboard is fully functional and production-ready!** 

All backend APIs are secured with authentication, all features are connected to the database, and the system follows security best practices.

If you need help with any specific feature, refer to this documentation or check the backend code in `administration.ts`.
