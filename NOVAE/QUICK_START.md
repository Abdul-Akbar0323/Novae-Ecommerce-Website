# Quick Start: Admin Dashboard Setup

## 🚀 5-Minute Setup

### Step 1: Create Admin Account (2 minutes)

```bash
cd NOVAE/backend

# Windows (PowerShell)
$env:ADMIN_EMAIL="admin@yourdomain.com"
$env:ADMIN_NAME="Administrator"
$env:ADMIN_PASSWORD="SecurePass123!"
npm run admin

# Linux/Mac (Terminal)
export ADMIN_EMAIL="admin@yourdomain.com"
export ADMIN_NAME="Administrator"
export ADMIN_PASSWORD="SecurePass123!"
npm run admin
```

**✅ Success message:** "Administrator created. Clear ADMIN_PASSWORD from your environment."

### Step 2: Start Application (1 minute)

```bash
# Terminal 1 - Backend
cd NOVAE/backend
npm run dev

# Terminal 2 - Frontend
cd NOVAE/frontend
npm run dev
```

### Step 3: Login to Admin Dashboard (1 minute)

Open browser: **http://localhost:5173/admin**

Login with:
- Email: `admin@yourdomain.com`
- Password: `SecurePass123!` (or whatever you set)

### Step 4: Explore Features (1 minute)

**You now have access to:**
- ✅ Dashboard with real-time statistics
- ✅ Product management (create, edit, delete)
- ✅ Order management (view, update status, refunds)
- ✅ Customer management
- ✅ Inventory tracking
- ✅ Image uploads
- ✅ Coupon creation
- ✅ Website content editor
- ✅ Review moderation
- ✅ Activity logs

---

## 📊 What's Already Working

### ✅ BACKEND (100% Complete & Secure)

**All APIs are implemented and protected:**

1. **Dashboard Analytics** → Real-time stats from database
2. **Products CRUD** → Create, read, update, archive products
3. **Categories** → Organize products
4. **Collections** → Group products
5. **Orders** → Full order management with status workflow
6. **Customers** → View and search customers
7. **Inventory** → Track and adjust stock levels
8. **Images** → Secure upload with validation
9. **Coupons** → Discount code management
10. **Reviews** → Approve/reject customer reviews
11. **Contact Messages** → Handle inquiries
12. **Website Content** → Edit homepage, about, FAQ without code
13. **Audit Logs** → Track all admin actions

**Security Features:**
- ✅ Admin-only access (role-based)
- ✅ HTTP-only secure cookies
- ✅ CSRF protection
- ✅ Rate limiting (500/15min)
- ✅ Password hashing (bcrypt)
- ✅ Session management
- ✅ Input validation (Zod)
- ✅ Audit logging

### ✅ FRONTEND (2 Options Available)

**Option 1: /admin** (Original - Fully Functional)
- Tab-based navigation
- All features working
- 1291 lines of code
- Connected to all APIs

**Option 2: /admin-new** (Modern UI)
- Professional sidebar navigation
- Modern dashboard with charts
- Card-based layout
- Better visual hierarchy

---

## 🎯 Common Tasks

### Create a Product
1. Go to **Products** tab
2. Click **Add Product**
3. Fill in:
   - Product ID (e.g., `shirt-001`)
   - Name (e.g., "Classic White Shirt")
   - Slug (e.g., `classic-white-shirt`)
   - Category
   - Price in cents (e.g., `4999` for $49.99)
4. Upload images
5. Add colors: `White | #FFFFFF` (one per line)
6. Add sizes: `S`, `M`, `L`, `XL` (one per line)
7. Click **Save**

### Manage Orders
1. Go to **Orders** tab
2. Search by order number or filter by status
3. Click on order to view details
4. Update status: `placed` → `confirmed` → `shipped` → `delivered`
5. Add tracking number for shipped orders
6. Process refunds if needed (COD only)

### Adjust Inventory
1. Go to **Inventory** tab
2. Enter **Variant ID** (from product variants)
3. Enter **Stock Change** (positive to add, negative to remove)
4. Enter **Reason** (e.g., "Restocking from supplier")
5. Click **Adjust Stock**

### Create Coupon
1. Go to **Coupons** tab
2. Click **Add Coupon**
3. Enter:
   - Code (e.g., `SUMMER20`)
   - Discount % (e.g., `20`)
   - Minimum order (e.g., `5000` for $50)
   - Max uses (e.g., `100`)
   - Expiration date
4. Toggle **Active**
5. Click **Save**

### Edit Website Content
1. Go to **Website Content** tab
2. Expand sections (Homepage, About, FAQ, etc.)
3. Edit text fields
4. Upload images where needed
5. Click **Save Website Content**
6. Changes appear immediately on storefront

---

## 🔍 Dashboard Statistics Explained

**Total Revenue** - Sum of all paid orders (status ≠ cancelled)

**Total Orders** - Count of all orders in database

**Total Products** - Count of products (active + inactive)

**Total Customers** - Count of users with role = CUSTOMER

**Pending Orders** - Orders with status: placed, confirmed, or processing

**Low Stock Items** - Products with total variant stock ≤ 5 units

**Monthly Sales** - Revenue grouped by month (last 12 months)

**Best Selling** - Products ranked by quantity sold

**Recent Orders** - Last 5 orders by creation date

**Recent Customers** - Last 5 customer registrations

---

## 🛡️ Security Notes

### Admin Account Creation
- Only via backend script (`npm run admin`)
- Cannot register admins through UI
- Prevents duplicate creation
- Password must be 12+ characters

### Admin Access
- Every `/admin/*` API checks for admin role
- Frontend redirects non-admins to login
- Sessions expire after 30 days
- CSRF token validated on mutations

### Password Security
- Hashed with bcrypt (10 rounds)
- Never stored in plain text
- Never exposed in API responses
- Cannot be retrieved (only reset)

### Image Uploads
- Only PNG, JPEG, WebP allowed
- Max 5MB per file
- Binary content validated
- Unique UUID filenames
- No path traversal possible

---

## 📱 Access Points

### Admin Interfaces
- **Original:** http://localhost:5173/admin
- **Modern UI:** http://localhost:5173/admin-new

### Customer Storefront
- **Homepage:** http://localhost:5173/
- **Shop:** http://localhost:5173/shop
- **Account:** http://localhost:5173/account

### API Health Checks
- **Health:** http://localhost:3000/health
- **Ready:** http://localhost:3000/ready

---

## ⚠️ Important Notes

1. **Admin Password:** Remove from environment after first admin created
2. **Database:** Ensure PostgreSQL is running before starting backend
3. **Environment:** Copy `.env.example` to `.env` in backend folder
4. **Ports:** Backend runs on 3000, Frontend on 5173 (Vite default)
5. **CORS:** Frontend must match `APP_ORIGIN` in backend .env
6. **Images:** Uploaded to `backend/uploads/` directory
7. **Production:** Use HTTPS and set `NODE_ENV=production`

---

## 🐛 Quick Troubleshooting

**"Access Denied"**
→ Create admin account first: `npm run admin`

**Backend won't start**
→ Check PostgreSQL is running
→ Verify DATABASE_URL in .env

**Frontend can't connect**
→ Verify backend is running on port 3000
→ Check APP_ORIGIN matches frontend URL

**Images not uploading**
→ Create `uploads/` folder in backend directory
→ Check file size (max 5MB) and type (PNG/JPEG/WebP)

**Orders not updating**
→ Check valid status transitions (see guide)
→ Cannot cancel paid orders without refund first

---

## 📚 Full Documentation

For complete documentation, see: **ADMIN_DASHBOARD_GUIDE.md**

Includes:
- Complete API reference
- Database schema details
- Security best practices
- Production deployment guide
- All features explained

---

## ✅ You're Ready!

Your admin dashboard is **fully functional and production-ready**. All features are connected to secure backend APIs with proper authentication and validation.

**Start managing your e-commerce store now!** 🎉

Questions? Check the full guide or review the code in:
- `backend/src/modules/administration.ts` (all APIs)
- `frontend/src/pages/Admin.tsx` (admin UI)
