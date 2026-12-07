# ডেটাবেস ও হোস্টিং সেটআপ গাইড (ALVINA Laravel)

এই গাইডে দেখানো হয়েছে কীভাবে cPanel, VPS অথবা InfinityFree হোস্টিং-এ MySQL 8 ডেটাবেস তৈরি করে ALVINA Laravel সাইট অনলাইনে চালু করবেন।

## ধাপ ১: অ্যাসেট বিল্ড ও ফাইল আপলোড করুন
১. আপনার কম্পিউটারে বা সার্ভারে টার্মিনাল খুলে `laravel/` ফোল্ডারে নিচের কমান্ড দিয়ে Tailwind CSS / Vite অ্যাসেট ও PHP ডিপেন্ডেন্সি বিল্ড করুন:
```bash
npm install && npm run build
composer install --no-dev --optimize-autoloader
```
২. `laravel/` ফোল্ডারের সব ফাইল (`.htaccess`, `public/` সহ বিল্ড হওয়া `public/build/`, `app/`, `config/`, `database/`, `vendor/` ইত্যাদি) আপনার হোস্টিং-এর মূল ফোল্ডারে (`htdocs` অথবা `public_html`) আপলোড করুন।
৩. রুট `.htaccess` ফাইলটি স্বয়ংক্রিয়ভাবে সব ভিজিটর রিকোয়েস্ট `public/` ফোল্ডারে পাঠিয়ে দেবে এবং সংবেদনশীল ফাইল (`.env`, `config`, `database`, `vendor`) সুরক্ষিত রাখবে।

## ধাপ ২: MySQL 8 ডেটাবেস তৈরি করুন
১. আপনার cPanel বা InfinityFree কন্ট্রোল প্যানেলে লগইন করে **MySQL Databases** সেকশনে যান।
২. একটি নতুন ডেটাবেস তৈরি করুন (যেমন: `alvina_db`)।
৩. একটি নতুন ডেটাবেস ইউজার ও শক্তিশালী পাসওয়ার্ড তৈরি করুন।
৪. ওই ইউজারকে ডেটাবেসের সাথে **Add User to Database** করে **All Privileges** দিন।

## ধাপ ৩: `.env` ফাইল কনফিগার করুন
১. সার্ভারের ফাইল ম্যানেজারে `.env.example` ফাইলটি কপি করে `.env` নামে সেভ করুন।
২. `.env` ফাইলে নিচের তথ্যগুলো বসান:
```env
APP_NAME="ALVINA"
APP_ENV=production
APP_DEBUG=false
APP_TIMEZONE=Asia/Dhaka
APP_URL=https://yourdomain.com

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=আপনার_ডেটাবেস_নাম
DB_USERNAME=আপনার_ডেটাবেস_ইউজার
DB_PASSWORD=আপনার_ডেটাবেস_পাসওয়ার্ড
```
*(InfinityFree ব্যবহার করলে `DB_HOST`-এ আপনার কন্ট্রোল প্যানেলে দেওয়া MySQL Hostname বসান, যেমন `sqlXXX.infinityfree.com`।)*

## ধাপ ৪: অ্যাপ কী, মাইগ্রেশন, ডিফল্ট সেটিংস ও অ্যাডমিন তৈরি করুন
আপনার হোস্টিং টার্মিনাল (SSH) বা PHP CLI-তে নিচের কমান্ডগুলো একে একে চালান:

১. এনক্রিপশন কী তৈরি করুন:
```bash
php artisan key:generate
```

২. ডেটাবেসের সব টেবিল তৈরি করুন ও প্রাথমিক সেটিংস লোড করুন:
```bash
php artisan migrate --force
php artisan db:seed --force
```

৩. গ্যালারি ছবির জন্য পাবলিক স্টোরেজ লিংক করুন:
```bash
php artisan storage:link
```

৪. প্রথম অ্যাডমিন অ্যাকাউন্ট তৈরি করুন (সিস্টেমে কোনো ডিফল্ট পাসওয়ার্ড রাখা হয়নি):
```bash
php artisan admin:create
```
এখানে নাম, ইমেইল, রোল (`Founder` / `Super Admin` / `Admin`) এবং কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিয়ে আপনার অ্যাডমিন অ্যাকাউন্ট তৈরি করুন।

৫. প্রোডাকশন ক্যাশ অপ্টিমাইজ করুন:
```bash
php artisan optimize
```

## ধাপ ৫: ক্রন জব ও লগইন
১. অটোমেটেড এনক্রিপ্টেড ব্যাকআপ ও কিউ চালানোর জন্য cPanel Cron Jobs-এ প্রতি মিনিটে নিচের কমান্ডটি যুক্ত করুন:
```cron
* * * * * cd /home/username/public_html && php artisan schedule:run >> /dev/null 2>&1
```
২. ব্রাউজারে `https://yourdomain.com/admin/login` ওপেন করে আপনার তৈরি করা ইমেইল ও পাসওয়ার্ড দিয়ে ড্যাশবোর্ডে প্রবেশ করুন।

---

### গুরুত্বপূর্ণ নিরাপত্তা নোট
- `.env` ফাইল কখনোই শেয়ার বা পাবলিক করবেন না।
- সাইট লাইভ হয়ে গেলে `APP_DEBUG=false` রাখা আছে কি না নিশ্চিত করুন।
- নতুন ইমেজ গ্যালারিতে আপলোড করতে অ্যাডমিন প্যানেলের **Media Gallery** ব্যবহার করুন; সব ইমেজ ফিল্ডের পাশের **Choose from Gallery** বাটনে ক্লিক করেই সেগুলো ব্যবহার করা যাবে।
