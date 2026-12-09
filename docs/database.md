# ساختار پایگاه داده (فاز ۱-الف)

وضعیت: پیاده‌سازی و آزمون‌شده با node:sqlite. آزمون در مرورگر (sql.js) باید روی دستگاه کاربر انجام شود.

جدول‌های این فاز: projects، pumps، motors، energy_systems (+ schema_migrations).
جدول‌های equipment، project_equipment، calculations، warnings، reports در فازهای بعد با مهاجرت جدید اضافه می‌شوند.

## تفاوت‌ها با بخش ۱۵ سند (برای تأیید)
- projects: افزوده‌شدن usage_type و user_level (طبق صفحهٔ اول، بخش ۷) و wizard_step (برای ذخیرهٔ خودکار پیشرفت).
- pumps: افزوده‌شدن converter_to_motor_distance و current_starting_method (طبق صفحهٔ دوم)، و sources_json برای وضعیت منبع هر داده (قاعدهٔ ۵ بخش ۷).
- motors: افزوده‌شدن power_unit، extra_json (اطلاعات تکمیلی حالت مهندسی) و sources_json.
- energy_systems: یک رکورد برای هر پروژه (UNIQUE).

## قراردادها
- توان خروجی موتور همیشه kW؛ power_unit فقط واحد نمایشی است.
- راندمان و ضریب توان به‌صورت نسبت (0 تا 1)، نه درصد. مقدار 88 رد می‌شود.
- فیلد خالی NULL می‌ماند و با مقدار فرضی پر نمی‌شود.
- وضعیت منبع: nameplate، datasheet، manual، calculated، estimated.
