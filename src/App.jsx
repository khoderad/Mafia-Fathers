import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
import AuthGate, { ResetPassword } from './AuthGate';

const faTranslations = {
  "CITY": "شهر",
  "EMPIRE": "امپراتوری",
  "HOUSING": "مسکن",
  "TERRITORY": "قلمرو",
  "FAMILY": "خانواده",
  "WARS": "جنگ‌ها",
  "JOBS": "شغل‌ها",
  "RANKINGS": "رتبه‌بندی",
  "BUILD YOUR CITY. SHAPE YOUR LEGACY.": "شهرت را بساز، میراثت را شکل بده.",
  "THE CITY IS YOURS TO TAKE": "این شهر برای تصاحب توست",
  "WELCOME BACK,": "خوش برگشتی،",
  "DON.": "رئیس.",
  "Build your family. Control the streets. Become a legend.": "خانواده‌ات را بساز، خیابان‌ها را کنترل کن و به یک افسانه تبدیل شو.",
  "SEASON 01": "فصل ۰۱",
  "THE RISE": "ظهور",
  "NEW YORK · 1928": "نیویورک · ۱۹۲۸",
  "PLAYER": "بازیکن",
  "DON": "رئیس",
  "NO FAMILY": "بدون خانواده",
  "CASH": "پول نقد",
  "RESPECT": "احترام",
  "POWER": "قدرت",
  "INCOME": "درآمد",
  "YOUR EMPIRE": "قلمرو تو",
  "Little Italy District": "منطقه ایتالیای کوچک",
  "ADMIN EDIT MODE": "حالت ویرایش مدیر",
  "SHARED CITY": "شهر مشترک",
  "STRUCTURES": "ساختمان‌ها",
  "HOMES": "خانه‌ها",
  "CIVIC": "مراکز شهری",
  "PARKS": "پارک‌ها",
  "TREES": "درختان",
  "PEOPLE": "مردم",
  "STREETS": "خیابان‌ها",
  "ALLEYS": "کوچه‌ها",
  "VEHICLES": "وسایل نقلیه",
  "BACK TO MAP": "بازگشت به نقشه",
  "RESIDENTIAL PROPERTY MARKET": "بازار املاک مسکونی",
  "FLOORS": "طبقه",
  "FOR SALE": "برای فروش",
  "APARTMENTS": "آپارتمان‌ها",
  "LOCATION PRICE INDEX": "شاخص قیمت منطقه",
  "HIDE UNIT REGISTER": "پنهان کردن فهرست واحدها",
  "SHOW UNIT OWNERS": "نمایش مالکان واحدها",
  "UPDATING UNIT REGISTER...": "در حال به‌روزرسانی فهرست واحدها...",
  "UNIT": "واحد",
  "FLOOR": "طبقه",
  "YOUR PROPERTY": "ملک تو",
  "AVAILABLE": "آزاد",
  "SELL": "فروش",
  "SOLD": "فروخته‌شده",
  "LOCKED": "قفل‌شده",
  "BUY": "خرید",
  "SHARED CITY FACILITY": "مجموعه عمومی شهر",
  "FACILITY TYPE": "نوع مجموعه",
  "ENTER BUILDING": "ورود به ساختمان",
  "DISTRICT EXPANSION": "گسترش منطقه",
  "Vacant Land": "زمین خالی",
  "OWNED": "متعلق به تو",
  "CLOSE DETAILS": "بستن جزئیات",
  "MANAGE LAND": "مدیریت زمین",
  "RESIDENTIAL UNITS ONLY": "فقط واحدهای مسکونی",
  "PROPERTY MANAGEMENT": "مدیریت ملک",
  "MANAGE PROPERTY": "مدیریت ملک",
  "BUILDING LEVEL": "سطح ساختمان",
  "Upgrade cost": "هزینه ارتقا",
  "Daily influence": "نفوذ روزانه",
  "UPGRADE PROPERTY": "ارتقای ملک",
  "ENTER PROPERTY": "ورود به ملک",
  "BACK TO CITY": "بازگشت به شهر",
  "PRIVATE PROPERTY · LITTLE ITALY": "ملک خصوصی · ایتالیای کوچک",
  "FAMILY CONTROLLED": "تحت کنترل خانواده",
  "ROOM": "اتاق",
  "EXPLORE PROPERTY": "گشت‌وگذار در ملک",
  "AREAS": "بخش",
  "CURRENT ROOM": "اتاق فعلی",
  "PROPERTY LEVEL": "سطح ملک",
  "HOURLY CONTRIBUTION": "درآمد ساعتی",
  "FAMILY CASH": "دارایی خانواده",
  "THE INNER CIRCLE · ONLINE NETWORK": "حلقه نزدیکان · شبکه آنلاین",
  "Your Family": "خانواده تو",
  "Connect with real players across the city.": "با بازیکنان واقعی در سراسر شهر ارتباط برقرار کن.",
  "YOUR ONLINE FAMILY": "خانواده آنلاین تو",
  "MEMBERS": "عضو",
  "MAKE LEADER": "تعیین به‌عنوان رهبر",
  "REMOVE": "حذف",
  "LEAVE FAMILY": "ترک خانواده",
  "START YOUR ORGANISATION": "سازمانت را تشکیل بده",
  "No online family yet": "هنوز خانواده آنلاینی نداری",
  "Enter a unique family name": "یک نام منحصربه‌فرد برای خانواده وارد کن",
  "CREATE FAMILY": "ایجاد خانواده",
  "Or join an existing family. Each player can belong to one online family.": "یا به یک خانواده موجود بپیوند. هر بازیکن فقط می‌تواند عضو یک خانواده آنلاین باشد.",
  "No families found yet. Create the first one.": "هنوز خانواده‌ای پیدا نشد. اولین خانواده را بساز.",
  "LIVE PLAYER CONFLICT": "درگیری زنده بازیکنان",
  "Family War Room": "اتاق جنگ خانواده",
  "DECLARE WAR ON ANOTHER FAMILY": "به یک خانواده دیگر اعلام جنگ کن",
  "Another family must register before you can challenge it.": "برای مبارزه باید خانواده دیگری ثبت‌نام کند.",
  "Join or create an online family to participate in player wars.": "برای شرکت در جنگ بازیکنان، به یک خانواده آنلاین بپیوند یا آن را بساز.",
  "COMPLETED": "پایان‌یافته",
  "DECLINED": "ردشده",
  "INCOMING CHALLENGE": "چالش دریافتی",
  "AWAITING RESPONSE": "در انتظار پاسخ",
  "PENDING": "در انتظار",
  "ACCEPT WAR": "پذیرش جنگ",
  "DECLINE": "رد کردن",
  "No family wars yet. Challenge a rival to begin.": "هنوز جنگ خانوادگی‌ای وجود ندارد. برای شروع به یک رقیب حمله کن.",
  "CREW MEMBERS": "اعضای گروه",
  "DRIVERS": "راننده‌ها",
  "ENFORCERS": "نیروهای اجرایی",
  "ACCOUNTANTS": "حسابدارها",
  "RECRUIT NEW MEMBERS": "استخدام اعضای جدید",
  "CREW FULL": "ظرفیت گروه تکمیل است",
  "CAREER OFFICE · EMPLOYMENT & UNDERWORLD": "اداره مشاغل · کار و دنیای زیرزمینی",
  "RESIDENTIAL REAL ESTATE": "املاک مسکونی",
  "Apartment Market": "بازار آپارتمان",
  "Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.": "در ساختمان‌های مسکونی شهر آپارتمان بخر. هر واحد فقط یک مالک دارد و موقعیت و طبقه ارزش آن را تعیین می‌کند. املاک تجاری هنوز فعال نیستند.",
  "AVAILABLE OWNED PLOT": "زمین تحت مالکیت قابل استفاده",
  "NONE": "هیچ‌کدام",
  "Ready for a new acquisition": "آماده خرید جدید",
  "Secure an empty plot from the city map": "از نقشه شهر یک زمین خالی تصاحب کن",
  "LOCATION INDEX": "شاخص موقعیت",
  "Starting price": "قیمت پایه",
  "VIEW UNITS & OWNERS": "مشاهده واحدها و مالکان",
  "THE CITY IS DIVIDED": "شهر تقسیم شده است",
  "Territory Wars": "جنگ قلمروها",
  "Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.": "خانواده‌های رقیب مناطق را کنترل می‌کنند. اعتبارت را افزایش بده، متخصص استخدام کن و قلمرو آن‌ها را تصاحب کن تا نفوذ دائمی و درآمد ساعتی به دست بیاوری.",
  "INCOMING RIVAL ATTACK": "حمله گروه رقیب",
  "Your defense:": "قدرت دفاعی تو:",
  "Enemy force:": "قدرت دشمن:",
  "TO DEFEND": "برای دفاع",
  "DEFEND DISTRICT": "دفاع از منطقه",
  "DISTRICTS CONTROLLED": "مناطق تحت کنترل",
  "TERRITORY INCOME": "درآمد قلمرو",
  "YOUR FAMILY POWER": "قدرت خانواده تو",
  "FAMILY CONTROL": "کنترل خانواده",
  "OPERATION ACTIVE": "عملیات فعال",
  "RIVAL CONTROL": "کنترل رقیب",
  "YOUR DISTRICT DEFENSE": "دفاع منطقه تو",
  "RIVAL DEFENSE": "دفاع رقیب",
  "Fortification level": "سطح استحکامات",
  "PERMANENT HOURLY INCOME": "درآمد ساعتی دائمی",
  "REINFORCE": "تقویت",
  "Required respect": "احترام موردنیاز",
  "Operation cost": "هزینه عملیات",
  "CREW RETURNED": "گروه بازگشت",
  "TAKING THE DISTRICT": "در حال تصاحب منطقه",
  "CLAIM DISTRICT": "تصاحب منطقه",
  "CREW IN THE FIELD…": "گروه در میدان است…",
  "CREW BUSY": "گروه مشغول است",
  "NEED MORE RESPECT": "احترام بیشتری لازم داری",
  "NEED A FAMILY CREW": "به اعضای خانواده نیاز داری",
  "NOT ENOUGH CASH": "پول کافی نیست",
  "OUTPOWERED BY RIVALS": "قدرت رقیب بیشتر است",
  "LAUNCH TERRITORY ATTACK": "آغاز حمله به قلمرو",
  "WHO RULES THE CITY?": "چه کسی بر شهر حکومت می‌کند؟",
  "Online Family Rankings": "رتبه‌بندی خانواده‌های آنلاین",
  "Live standings for families registered in Nexora City, ranked by verified member count.": "جدول زنده خانواده‌های ثبت‌شده در نکساورا سیتی بر اساس تعداد اعضای تأییدشده.",
  "LEADER": "رهبر",
  "No online families have registered yet. Create one in the FAMILY section to enter the rankings.": "هنوز خانواده‌ای ثبت نشده است. برای ورود به رتبه‌بندی، از بخش خانواده یک خانواده بساز.",
  "ROOT ADMINISTRATION": "مدیریت اصلی",
  "CITY STRUCTURE CONTROL": "مدیریت ساختار شهر",
  "Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.": "یک ساختمان روی نقشه انتخاب کن و کاربری رسمی آن را مشخص کن. تغییرات برای همه بازیکنان ذخیره و نمایش داده می‌شود.",
  "SHARED PUBLIC FACILITIES": "مراکز عمومی مشترک",
  "START SELECTING ON THE MAP": "انتخاب روی نقشه را شروع کن",
  "BUILDING CATEGORY": "دسته‌بندی ساختمان",
  "PUBLIC BUILDING NAME": "نام ساختمان عمومی",
  "CONFIRM & PUBLISH TO ALL PLAYERS": "تأیید و انتشار برای همه بازیکنان",
  "REMOVE CITY ASSIGNMENT": "حذف کاربری شهری",
  "PLAYER PROFILE": "پروفایل بازیکن",
  "ACCOUNT SETTINGS": "تنظیمات حساب",
  "SOCIAL": "اجتماعی",
  "FRIENDS": "دوستان",
  "SEARCH": "جستجو",
  "ADD FRIEND": "افزودن دوست",
  "FRIEND": "دوست",
  "REQUEST PENDING": "درخواست در انتظار",
  "No friends yet. Search for a player above.": "هنوز دوستی نداری. نام یک بازیکن را جستجو کن.",
  "FRIEND REQUESTS": "درخواست‌های دوستی",
  "ACCEPT": "پذیرفتن",
  "SENT REQUESTS": "درخواست‌های ارسال‌شده",
  "WAITING FOR RESPONSE": "در انتظار پاسخ",
  "No incoming friend requests.": "درخواست دوستی جدیدی نداری.",
  "FAMILY MEMBERS": "اعضای خانواده",
  "YOUR ROLE": "نقش تو",
  "MY FAMILY REQUESTS": "درخواست‌های خانواده من",
  "FAMILY JOIN REQUESTS": "درخواست‌های عضویت در خانواده",
  "REQUEST TO JOIN": "درخواست عضویت",
  "No families available yet.": "هنوز خانواده‌ای در دسترس نیست.",
  "GAME LANGUAGE": "زبان بازی",
  "APPLY LANGUAGE": "تأیید و اعمال زبان",
  "Language preference saved successfully.": "زبان بازی با موفقیت ذخیره شد.",
  "Your language preference is saved to your account.": "زبان انتخابی در حساب تو ذخیره می‌شود.",
  "CONNECTED ACCOUNTS": "حساب‌های متصل",
  "Login email": "ایمیل ورود",
  "Password": "رمز عبور",
  "Managed by secure sign-in": "توسط ورود امن مدیریت می‌شود",
  "Email account": "حساب ایمیل",
  "ACCOUNT DELETION": "حذف حساب",
  "DELETE ACCOUNT · NOT AVAILABLE YET": "حذف حساب · هنوز فعال نیست",
  "NEXORA CITY · LIVE": "نکساورا سیتی · زنده",
  "CHAT": "گفت‌وگو",
  "GLOBAL CHAT": "گفت‌وگوی عمومی",
  "FAMILY CHAT": "گفت‌وگوی خانواده",
  "Join a family to unlock Family Chat.": "برای فعال شدن گفت‌وگوی خانواده، عضو یک خانواده شو.",
  "No messages yet. Start the conversation.": "هنوز پیامی وجود ندارد. گفتگو را شروع کن.",
  "Write a message...": "پیامت را بنویس...",
  "SEND": "ارسال",
  "CLOSE": "بستن",
  "OPEN CHAT": "باز کردن گفتگو",
  "POLICE DISPATCH": "مرکز فرماندهی پلیس",
  "RESPOND": "پاسخ",
  "BALANCE": "موجودی",
  "TOTAL NET WORTH*": "ارزش کل دارایی*",
  "IN-GAME ADDRESS": "نشانی داخل بازی",
  "JOINED THE CITY": "تاریخ ورود به شهر",
  "CHANGE USERNAME": "تغییر نام کاربری",
  "SAVE USERNAME": "ذخیره نام کاربری",
  "SAVING...": "در حال ذخیره...",
  "NEXORA CITY · ACCOUNT": "نکساورا سیتی · حساب کاربری",
  "NEXORA CITY © 2026": "نکساورا سیتی © ۲۰۲۶",
  "EARLY DEVELOPMENT BUILD": "نسخه در حال توسعه",
  "NOT CONNECTED": "متصل نیست",
  "CONNECTED": "متصل",
  "Close": "بستن",
  "SAVE": "ذخیره",
  "CANCEL": "لغو",
  "CONFIRM": "تأیید",
  "BACK": "بازگشت",
  "UPGRADE": "ارتقا",
  "SELL ASSET": "فروش دارایی",
  "HOURLY INCOME": "درآمد ساعتی",
  "Next upgrade": "ارتقای بعدی",
  "VIEW": "مشاهده",
  "Municipal Employee": "کارمند شهرداری",
  "Bank Employee": "کارمند بانک",
  "Police Officer": "افسر پلیس",
  "Street Criminal": "خلافکار خیابانی",
  "Rob a House": "سرقت از خانه",
  "Rob a Bank": "سرقت از بانک",
  "Street Hideout": "مخفیگاه خیابانی",
  "MULBERRY STREET": "خیابان مال‌بری",
  "DENSE CITY BLOCK": "بافت متراکم شهری",
  "Blend into the evening crowd": "در جمعیت عصرگاهی گم شو",
  "A narrow street lined with tenements, shopfronts and warm street lamps.": "خیابانی باریک با ساختمان‌های مسکونی، مغازه‌ها و چراغ‌های گرم خیابانی.",
  "BACK ALLEY GARAGE": "گاراژ کوچه پشتی",
  "VEHICLE EXTRACTION": "خارج کردن خودرو",
  "Get the vehicle out of the district": "خودرو را از منطقه خارج کن",
  "A quiet service lane behind the neighborhood garages.": "مسیر خدماتی خلوتی پشت گاراژهای محله.",
  "LITTLE ITALY · MAIN ROAD": "خیابان اصلی ایتالیای کوچک",
  "COLLECTION ROUTE": "مسیر جمع‌آوری",
  "Complete the neighborhood collection": "جمع‌آوری محله را کامل کن",
  "A row of family-owned storefronts under the glow of old lamps.": "ردیفی از مغازه‌های خانوادگی زیر نور چراغ‌های قدیمی.",
  "EAST DOCKS": "اسکله‌های شرقی",
  "NIGHT TRANSIT": "انتقال شبانه",
  "Reach the drop point before sunrise": "پیش از طلوع به محل تحویل برس",
  "Industrial warehouses, wet pavement and distant harbor lights.": "انبارهای صنعتی، خیابان‌های خیس و نورهای دوردست بندر.",
  "RIVAL TERRITORY": "قلمرو رقیب",
  "Observe the rival meeting point": "محل ملاقات رقیب را زیر نظر بگیر",
  "A dim corner overlooking a guarded rival property.": "گوشه‌ای تاریک مشرف به ملک محافظت‌شده رقیب.",
  "OLD TOWN": "بافت قدیمی",
  "LUXURY RESIDENTIAL": "منطقه مسکونی لوکس",
  "UPPER EAST SIDE": "آپِر ایست ساید",
  "FINANCIAL DISTRICT": "منطقه مالی",
  "MARKET QUARTER": "محله بازار",
  "CENTRAL DISTRICT": "منطقه مرکزی",
  "HARBOR VIEW": "نمای بندر",
  "WAREHOUSE DISTRICT": "منطقه انبارها",
  "INDUSTRIAL ZONE": "منطقه صنعتی",
  "WASHINGTON PARK": "پارک واشنگتن",
  "RIVERSIDE GARDENS": "باغ‌های کنار رودخانه",
  "LIBERTY COMMON": "میدان لیبرتی",
  "MAPLEWOOD PARK": "پارک میپل‌وود",
  "CITY HALL": "شهرداری",
  "POLICE WEST": "پلیس غرب",
  "POLICE EAST": "پلیس شرق",
  "ST. MARY HOSPITAL": "بیمارستان سنت مری",
  "RIVERSIDE HOSPITAL": "بیمارستان ریورساید",
  "MERCY HOSPITAL": "بیمارستان مرسی",
  "Assign civic or landmark building type": "نوع ساختمان عمومی یا شاخص را تعیین کن",
  "Iran local time": "ساعت محلی ایران",
  "Zoom in": "بزرگ‌نمایی",
  "Zoom out": "کوچک‌نمایی",
  "Fit island": "نمایش کل نقشه",
  "Toggle follow camera": "تغییر حالت دنبال‌کردن دوربین",
  "FOLLOW CAMERA · TAP A ROAD TO MOVE": "دوربین دنبال‌کننده · برای حرکت روی خیابان بزن",
  "FREE CAMERA · TAP A ROAD TO MOVE": "دوربین آزاد · برای حرکت روی خیابان بزن",
  "Character movement controls": "کنترل حرکت شخصیت",
  "Walk north": "حرکت به شمال",
  "Walk west": "حرکت به غرب",
  "Walk east": "حرکت به شرق",
  "Walk south": "حرکت به جنوب",
  "Public Bank": "بانک عمومی",
  "Police Station": "ایستگاه پلیس",
  "City Hall": "شهرداری",
  "Public Administration": "اداره عمومی",
  "Public Park": "پارک عمومی",
  "Municipal / Industrial Facility": "مجموعه شهری / صنعتی",
  "Public Garage": "پارکینگ عمومی",
  "Public Warehouse": "انبار عمومی",
  "Welcome home, Don. Your empire starts here.": "خوش آمدی رئیس. امپراتوری تو از اینجا آغاز می‌شود.",
  "Not enough cash to buy this apartment.": "برای خرید این آپارتمان پول کافی نداری.",
  "This unit has just been purchased by another player.": "این واحد همین حالا توسط بازیکن دیگری خریداری شده است.",
  "You no longer own this apartment.": "دیگر مالک این آپارتمان نیستی.",
  "Building name must contain at least 2 characters.": "نام ساختمان باید حداقل ۲ نویسه داشته باشد.",
  "Only public city facilities can be assigned by the administrator.": "مدیر فقط می‌تواند کاربری مراکز عمومی شهر را تعیین کند.",
  "City building published to every player.": "ساختمان شهری برای همه بازیکنان منتشر شد.",
  "Not enough cash to buy this land.": "برای خرید این زمین پول کافی نداری.",
  "Land acquired. Choose a property to build.": "زمین خریداری شد. ملکی را برای ساخت انتخاب کن.",
  "Not enough cash to construct this property.": "برای ساخت این ملک پول کافی نداری.",
  "Respect to acquire": "احترام موردنیاز برای تصاحب",
  "Buy and secure an empty plot on the city map first.": "ابتدا یک زمین خالی روی نقشه شهر بخر و تصاحب کن.",
  "Not enough cash to acquire this business.": "برای خرید این کسب‌وکار پول کافی نداری.",
  "Getaway Driver": "راننده فرار",
  "Street Enforcer": "نیروی اجرایی خیابانی",
  "Family Accountant": "حسابدار خانواده",
  "Your crew is full. Five members maximum for now.": "گروهت تکمیل است. فعلاً حداکثر پنج عضو می‌توانی داشته باشی.",
  "Not enough cash to recruit this member.": "برای استخدام این عضو پول کافی نداری.",
  "Not enough cash to train this specialist.": "برای آموزش این متخصص پول کافی نداری.",
  "Steal a Parked Car": "سرقت خودروی پارک‌شده",
  "Take a parked car across the district. Your first step into the city’s underworld.": "یک خودروی پارک‌شده را از منطقه خارج کن. اولین قدم تو در دنیای زیرزمینی شهر.",
  "Collect Protection Money": "جمع‌آوری حق‌السکوت",
  "Night Delivery": "تحویل شبانه",
  "Move a discreet package across the district before sunrise.": "پیش از طلوع، بسته‌ای محرمانه را از منطقه عبور بده.",
  "Watch the Rivals": "زیر نظر گرفتن رقبا",
  "Keep an eye on a rival crew and bring back useful information.": "گروه رقیب را زیر نظر بگیر و اطلاعات مفیدی جمع‌آوری کن.",
  "Requires 3 Respect · complete a street job first": "نیازمند ۳ امتیاز احترام · ابتدا یک مأموریت خیابانی انجام بده",
  "Requires 8 Respect and your first owned plot": "نیازمند ۸ امتیاز احترام و اولین زمین تحت مالکیت تو",
  "Requires 15 Respect and at least one crew member": "نیازمند ۱۵ امتیاز احترام و حداقل یک عضو گروه",
  "CHAPTER 01 · THE STREETS": "فصل ۰۱ · خیابان‌ها",
  "Earn $3,000 to buy your first plot": "۳٬۰۰۰ دلار به دست بیاور تا اولین زمینت را بخری",
  "Make your name on the streets. Buy a piece of Little Italy and turn it into your first hideout.": "در خیابان‌ها برای خودت اسم‌ورسمی بساز. بخشی از ایتالیای کوچک را بخر و آن را به اولین مخفیگاهت تبدیل کن.",
  "CHAPTER 02 · A PLACE TO CALL YOUR OWN": "فصل ۰۲ · جایی برای خودت",
  "Build your first street business": "اولین کسب‌وکار خیابانی‌ات را بساز",
  "Your land is secured. Put it to work by constructing a business or operation.": "زمینت را تصاحب کردی. با ساخت یک کسب‌وکار یا مرکز عملیاتی از آن استفاده کن.",
  "0 / 1 BUSINESS BUILT": "۰ / ۱ کسب‌وکار ساخته‌شده",
  "CHAPTER 03 · THE INNER CIRCLE": "فصل ۰۳ · حلقه نزدیکان",
  "Recruit your first specialist": "اولین متخصصت را استخدام کن",
  "A growing operation needs trusted people. Bring a driver, enforcer or accountant into the family.": "یک عملیات در حال گسترش به افراد قابل‌اعتماد نیاز دارد. یک راننده، نیروی اجرایی یا حسابدار به خانواده اضافه کن.",
  "0 / 1 CREW RECRUITED": "۰ / ۱ عضو استخدام‌شده",
  "CHAPTER 04 · A NAME IN THE CITY": "فصل ۰۴ · نامی در شهر",
  "Earn 50 Respect": "۵۰ امتیاز احترام به دست بیاور",
  "Your first crew member is in. Complete jobs and make the other families take notice.": "اولین عضو گروهت را جذب کردی. مأموریت‌ها را انجام بده تا خانواده‌های دیگر متوجه قدرتت شوند.",
  "/ 50 RESPECT": "/ ۵۰ احترام",
  "CHAPTER 05 · THE RISING FAMILY": "فصل ۰۵ · خانواده در حال رشد",
  "Expand to four family properties": "دارایی‌های خانواده را به چهار ملک افزایش بده",
  "/ 4 PROPERTIES": "/ ۴ ملک",
  "CHAPTER 06 · THE ECONOMIC EMPIRE": "فصل ۰۶ · امپراتوری اقتصادی",
  "Build your legitimate business empire": "امپراتوری تجاری قانونی خودت را بساز",
  "/ 4 KEY BUSINESSES · JEWELRY · MOTOR · FASHION · BANK": "/ ۴ کسب‌وکار اصلی · جواهرات · خودرو · پوشاک · بانک",
  "CHAPTER 07 · THE DON OF NEW YORK": "فصل ۰۷ · رئیس نیویورک",
  "Your empire is established": "امپراتوری تو شکل گرفته است",
  "4 / 4 KEY BUSINESSES · EMPIRE ESTABLISHED": "۴ / ۴ کسب‌وکار اصلی · امپراتوری تأسیس شد",
  "Family name must contain 3 to 32 characters.": "نام خانواده باید بین ۳ تا ۳۲ نویسه باشد.",
  "Leave your current family before creating another.": "برای ساخت خانواده جدید، ابتدا خانواده فعلی‌ات را ترک کن.",
  "That family name is already taken.": "این نام خانواده قبلاً انتخاب شده است.",
  "You already belong to a family.": "تو از قبل عضو یک خانواده هستی.",
  "Welcome to your new family.": "به خانواده جدیدت خوش آمدی.",
  "Only your online family leader can declare a war.": "فقط رهبر خانواده آنلاین می‌تواند اعلام جنگ کند.",
  "War challenge sent. Waiting for the rival leader to respond.": "درخواست جنگ ارسال شد. منتظر پاسخ رهبر رقیب بمان.",
  "War accepted. Battle result has been recorded.": "جنگ پذیرفته شد. نتیجه نبرد ثبت شده است.",
  "War challenge declined.": "درخواست جنگ رد شد.",
  "Leadership transferred successfully.": "رهبری با موفقیت منتقل شد.",
  "Member removed from your family.": "عضو از خانواده‌ات حذف شد.",
  "The leader cannot leave yet. Leadership transfer is not available.": "رهبر فعلاً نمی‌تواند خانواده را ترک کند؛ انتقال رهبری هنوز در دسترس نیست.",
  "You left the family.": "از خانواده خارج شدی.",
  "Your crew is on the move. Stay sharp, Don.": "گروهت در حرکت است. هوشیار باش رئیس.",
  "BUSTED · Police intercepted your operation. Your arrest and sentence have been recorded.": "دستگیر شدی · پلیس عملیاتت را متوقف کرد و دستگیری و محکومیتت ثبت شد.",
  "A criminal record permanently blocks government employment.": "سابقه کیفری برای همیشه استخدام دولتی را مسدود می‌کند.",
  "Task assigned. Complete the duty to receive your bonus.": "وظیفه تعیین شد. برای دریافت پاداش آن را کامل کن.",
  "Police officers cannot take part in criminal operations.": "افسران پلیس نمی‌توانند در عملیات مجرمانه شرکت کنند.",
  "Advance through the previous criminal stage first.": "ابتدا مرحله قبلی مسیر خلافکاری را تکمیل کن.",
  "Only the criminal career can progress to home and bank robberies.": "فقط مسیر خلافکاری امکان پیشرفت به سرقت خانه و بانک را دارد.",
  "This operation is cooling down.": "این عملیات در دوره انتظار است.",
  "UNKNOWN FAMILY": "خانواده ناشناس",
  "OPERATION IN PROGRESS…": "عملیات در حال انجام…",
  "REVEAL BATTLE RESULT": "نمایش نتیجه نبرد",
  "SELECT A STRIKE TEAM": "تیم حمله را انتخاب کن",
  "START FAMILY BATTLE": "شروع نبرد خانواده",
  "NOT SELECTED": "انتخاب نشده",
  "SECONDARY · RESIDENTIAL PROPERTY TRADER": "شغل دوم · معامله‌گر املاک مسکونی",
  "UNDERWORLD PATH · RANK": "مسیر زیرزمینی · رتبه",
  "GOVERNMENT SERVICE": "خدمات دولتی",
  "CAREER STATUS": "وضعیت شغلی",
  "NO FIXED SALARY · CRIME PROFITS": "بدون حقوق ثابت · درآمد از جرم",
  "NOT AVAILABLE": "در دسترس نیست",
  "✓ PROPERTY TRADING ENABLED": "✓ معامله املاک فعال است",
  "+ ADD PROPERTY TRADING AS SECOND JOB": "+ افزودن معامله املاک به‌عنوان شغل دوم",
  "CONFIRM CAREER SETTINGS": "تأیید تنظیمات شغلی",
  "START OPERATION": "شروع عملیات",
  "CREW IN THE FIELD": "گروه در میدان است",
  "JOB IN PROGRESS…": "مأموریت در حال انجام…",
  "CLAIM REWARD": "دریافت پاداش",
  "SEND CREW": "اعزام گروه",
  "Police Dispatch": "مرکز فرماندهی پلیس",
  "Bank Operations": "عملیات بانکی",
  "Municipal Services": "خدمات شهری",
  "Underworld Contracts": "قراردادهای زیرزمینی",
  "Search username (min 3 chars)": "جستجوی نام کاربری (حداقل ۳ نویسه)",
  "Close profile": "بستن پروفایل",
  "Close chat": "بستن گفتگو",
  "Open chat": "باز کردن گفتگو",
  "Little Italy": "ایتالیای کوچک",
  "YOUR FAMILY": "خانواده تو",
  "PLOT #": "قطعه زمین شماره",
  "ECONOMY & INFLATION": "اقتصاد و تورم",
  "CITY ECONOMY": "اقتصاد شهر",
  "Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.": "نرخ تورم ماهانه شهر را مدیریت کن. تغییرات در سرور اعتبارسنجی و ذخیره می‌شوند.",
  "MANUAL": "دستی",
  "AUTOMATIC": "خودکار",
  "DISABLED / FIXED": "غیرفعال / ثابت",
  "Admin-set monthly rate": "نرخ ماهانه تعیین‌شده توسط مدیر",
  "Server-calculated · monthly": "محاسبه توسط سرور · ماهانه",
  "Pause inflation; gameplay continues": "توقف تورم؛ بازی به‌طور عادی ادامه دارد",
  "CONFIRMED MONTHLY RATE": "نرخ ماهانه تأییدشده",
  "MANUAL MONTHLY INFLATION (%)": "تورم ماهانه دستی (درصد)",
  "Preview:": "پیش‌نمایش:",
  "% monthly": "درصد ماهانه",
  "Enter a rate to preview it.": "برای مشاهده پیش‌نمایش، نرخ را وارد کن.",
  "Existing player balances are never adjusted directly.": "موجودی فعلی بازیکنان مستقیماً تغییر نمی‌کند.",
  "AUTOMATIC ENGINE RULES": "تنظیمات موتور تورم خودکار",
  "Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.": "وزن‌های فرمول، محدودیت نرخ و حداقل پوشش داده را تعیین کن. هیچ مقدار پیش‌فرض تأییدنشده‌ای وارد نشده است. موتور پیش از اعمال نرخ به تراکنش‌های واقعی کیف پول و سوابق قیمت معاملات نیاز دارد.",
  "LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.": "قفل است: بخشی از جریان پول هنوز سمت کاربر پردازش می‌شود. حالت خودکار فقط پس از انتقال تمام درآمدها و هزینه‌ها به دفتر امن کیف پول سرور فعال خواهد شد.",
  "Base monthly rate (%)": "نرخ پایه ماهانه (درصد)",
  "Net issuance weight": "وزن خالص خلق پول",
  "Money velocity weight": "وزن سرعت گردش پول",
  "Traded price index weight": "وزن شاخص قیمت معاملات",
  "Target monthly velocity proxy": "هدف شاخص گردش ماهانه پول",
  "Minimum monthly rate (%)": "حداقل نرخ ماهانه (درصد)",
  "Maximum monthly rate (%)": "حداکثر نرخ ماهانه (درصد)",
  "Maximum rate change per month (%)": "حداکثر تغییر نرخ در ماه (درصد)",
  "Minimum ledger transactions": "حداقل تعداد تراکنش‌های دفتر",
  "Minimum active wallets": "حداقل تعداد کیف پول فعال",
  "Minimum traded-price records": "حداقل سوابق قیمت معامله‌شده",
  "Required": "الزامی",
  "SAVE AUTOMATIC RULES": "ذخیره قوانین تورم خودکار",
  "Automatic engine is enabled. Next scheduled run:": "موتور خودکار فعال است. اجرای زمان‌بندی‌شده بعدی:",
  "monthly schedule active": "زمان‌بندی ماهانه فعال است",
  "If data coverage is insufficient, the previous rate is retained.": "اگر داده کافی نباشد، نرخ قبلی حفظ می‌شود.",
  "No inflation history recorded yet.": "هنوز سابقه‌ای از تورم ثبت نشده است.",
  "CITY ECONOMY REPORT": "گزارش اقتصاد شهر",
  "MONTHLY INFLATION": "تورم ماهانه",
  "MANUAL RATE": "نرخ دستی",
  "AUTOMATIC RATE": "نرخ خودکار",
  "INFLATION DISABLED · FIXED ECONOMY": "تورم غیرفعال · اقتصاد ثابت",
  "PREVIEW & CONFIRM": "پیش‌نمایش و تأیید",
  "SAVING…": "در حال ذخیره…"
};

function translateText(value) {
  const trimmed=value.trim();
  if(!trimmed)return value;
  if(faTranslations[trimmed])return value.replace(trimmed,faTranslations[trimmed]);
  let result=value;
  for(const [source,target] of Object.entries(faTranslations)){
    if(source.length<4||!result.includes(source))continue;
    result=result.split(source).join(target);
  }
  return result;
}

const supportedLanguages = [
  { code: 'fa', label: '🇮🇷 فارسی' },
  { code: 'en', label: '🇬🇧 English' },
  { code: 'ar', label: '🇸🇦 العربية' },
  { code: 'es', label: '🇪🇸 Español' },
  { code: 'fr', label: '🇫🇷 Français' },
  { code: 'de', label: '🇩🇪 Deutsch' },
  { code: 'ru', label: '🇷🇺 Русский' },
  { code: 'tr', label: '🇹🇷 Türkçe' },
  { code: 'zh-CN', label: '🇨🇳 简体中文' },
  { code: 'pt-BR', label: '🇧🇷 Português (Brasil)' }
];

const publicCityBuildingTypes = ['bank','police','hospital','city_hall','office','park','factory','garage','warehouse'];

const careerOptions = [
  {id:'municipal',title:'Municipal Employee',icon:'🏛',salary:220,sideJobs:[],description:'Work for City Hall, keep public services running and receive a fixed hourly salary. This is a government career; criminal activity can cost you the job.'},
  {id:'bank',title:'Bank Employee',icon:'🏦',salary:320,sideJobs:['property'],description:'Work at the city bank and earn a reliable hourly salary. You may also trade residential property as a secondary occupation: held apartments gain 1% value per full day, up to 25%. A criminal arrest gets you fired.'},
  {id:'police',title:'Police Officer',icon:'🚔',salary:380,sideJobs:[],description:'Serve the city police department, earn a fixed salary and uphold the law. Police is an exclusive government career with no secondary occupation.'},
  {id:'criminal',title:'Street Criminal',icon:'🕶',salary:0,sideJobs:[],description:'Build a criminal reputation from pickpocketing to home robbery and bank heists. This is an underworld-only path: government jobs are permanently unavailable once you enter it.'}
];
const crimeOptions = [
  {id:'pickpocket',title:'Pickpocket',rank:1,icon:'♧',duration:45000,cooldown:5*60*1000,chance:20,reward:450,respect:2,description:'Target distracted pedestrians in crowded streets. A small first step into the underworld.',fine:900},
  {id:'home-robbery',title:'Rob a House',rank:2,icon:'⌂',duration:90000,cooldown:20*60*1000,chance:40,reward:1800,respect:7,description:'Break into a residence and take valuables. Requires a successful pickpocketing record and carries a greater police risk.',fine:3600},
  {id:'bank-heist',title:'Rob a Bank',rank:3,icon:'＄',duration:180000,cooldown:60*60*1000,chance:70,reward:6500,respect:20,description:'The highest-risk operation. A successful heist can change your fortune, but the police response is severe.',fine:13000},
  {id:'weapons-trade',title:'Black Market Arms Trade',rank:1,icon:'⚒',duration:150000,cooldown:90*60*1000,chance:65,reward:18000,respect:35,description:'A high-risk black-market business reserved for members of a weapons-specialist family.',fine:24000,familySpecialty:'weapons'},
  {id:'drug-dealing',title:'Street Supply Network',rank:1,icon:'◆',duration:180000,cooldown:120*60*1000,chance:75,reward:24000,respect:45,description:'Run a high-risk street supply operation with a family specialized in this underworld trade.',fine:32000,familySpecialty:'drugs'}
];

const initialBuildings = [
  { id: 1, name: 'Street Hideout', type: 'HQ', level: 1, x: 50, y: 55, icon: '⌂' },
];

const interiorProfiles = {
  HQ: {sign:'NC',subtitle:'CITY HEADQUARTERS',rooms:[
    {id:'main',icon:'⌂',label:'Family Hall',desc:'Gather your inner circle',title:'The Family Hall',detail:'The heart of the family. Make plans, review your rise and decide who deserves a seat at the table.',action:'OPEN FAMILY',tab:'family'},
    {id:'office',icon:'▤',label:'War Office',desc:'Plan your next operation',title:'War Planning Office',detail:'Choose street jobs, track your story objectives and send specialists into the field.',action:'VIEW OPERATIONS',tab:'jobs'},
    {id:'vault',icon:'＄',label:'Cash Vault',desc:'Review family finances',title:'The Cash Vault',detail:'Your family reserves are ready to fund expansion, upgrades and carefully planned operations.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'crew',icon:'♟',label:'Crew Quarters',desc:'Recruit and train specialists',title:'Crew Quarters',detail:'Your trusted specialists prepare here. Train them to improve their contribution to the family.',action:'MANAGE THE FAMILY',tab:'family'}
  ]},
  Nightclub:{sign:'♫',subtitle:'NIGHTLIFE & ENTERTAINMENT',rooms:[
    {id:'main',icon:'♫',label:'Main Floor',desc:'The club is open tonight',title:'Main Dance Floor',detail:'A lively room, a private stage and a steady stream of neighborhood guests keep this business moving.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'bar',icon:'◒',label:'The Bar',desc:'Guest service and sales',title:'The Bar',detail:'The bar serves guests throughout the night. Upgrade the property to grow its business potential.',action:'UPGRADE CLUB',tab:'empire'},
    {id:'office',icon:'▤',label:'Manager Office',desc:'Review the business',title:'Manager Office',detail:'Keep an eye on the club, its level and the income it contributes to your family.',action:'MANAGE ASSET',tab:'empire'},
    {id:'backstage',icon:'✦',label:'Backstage',desc:'Private family meetings',title:'Backstage Lounge',detail:'A quiet private room for trusted guests and important family conversations.',action:'VISIT FAMILY',tab:'family'}
  ]},
  Garage:{sign:'⚒',subtitle:'AUTOMOTIVE WORKSHOP',rooms:[
    {id:'main',icon:'▰',label:'Workshop Bay',desc:'Vehicles under service',title:'Workshop Bay',detail:'Mechanics work on vehicles and keep the family garage operating. A higher property level strengthens the business.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'tools',icon:'⚒',label:'Tool Room',desc:'Equipment and upgrades',title:'Tool Room',detail:'Your tools and equipment are the backbone of this operation. Invest in the property to expand capacity.',action:'UPGRADE GARAGE',tab:'empire'},
    {id:'office',icon:'▤',label:'Service Desk',desc:'Manage daily operations',title:'Service Desk',detail:'Review the garage asset and its contribution to the family income.',action:'MANAGE ASSET',tab:'empire'}
  ]},
  Safehouse:{sign:'◆',subtitle:'SECURE FAMILY RESIDENCE',rooms:[
    {id:'main',icon:'⌂',label:'Safe Room',desc:'A secure place to regroup',title:'Safe Room',detail:'A discreet refuge where trusted family members can regroup away from the streets.',action:'MANAGE FAMILY',tab:'family'},
    {id:'watch',icon:'◉',label:'Watch Room',desc:'Keep an eye on rivals',title:'Watch Room',detail:'Monitor rival pressure and check the districts your family currently controls.',action:'CHECK TERRITORY',tab:'territory'},
    {id:'briefing',icon:'▤',label:'Briefing Room',desc:'Prepare family operations',title:'Briefing Room',detail:'Review the next operation and choose the right specialist for the job.',action:'PLAN OPERATIONS',tab:'jobs'}
  ]},
  Warehouse:{sign:'▦',subtitle:'STORAGE & LOGISTICS',rooms:[
    {id:'main',icon:'▦',label:'Storage Floor',desc:'Family inventory space',title:'Storage Floor',detail:'A broad storage floor supports the family supply network. Property upgrades improve its value to the empire.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'loading',icon:'⇄',label:'Loading Dock',desc:'Goods in transit',title:'Loading Dock',detail:'Deliveries arrive and leave through the loading dock. Keep the operation upgraded and productive.',action:'VIEW OPERATIONS',tab:'jobs'},
    {id:'office',icon:'▤',label:'Logistics Office',desc:'Manage the property',title:'Logistics Office',detail:'Review the warehouse level and its passive income for the family.',action:'MANAGE ASSET',tab:'empire'}
  ]},
  Business:{sign:'＄',subtitle:'FAMILY BUSINESS',rooms:[
    {id:'main',icon:'⌂',label:'Public Floor',desc:'The business is open',title:'Business Floor',detail:'The public-facing space welcomes customers and supports the family’s legitimate income.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'office',icon:'▤',label:'Manager Office',desc:'Business administration',title:'Manager Office',detail:'Track the property, upgrade its facilities and improve the income it generates.',action:'MANAGE ASSET',tab:'empire'},
    {id:'stock',icon:'▦',label:'Stock Room',desc:'Supplies and inventory',title:'Stock Room',detail:'Supplies are organized here to keep the business running smoothly.',action:'VIEW MARKET',tab:'market'}
  ]},
  Operations:{sign:'⚙',subtitle:'FAMILY OPERATIONS',rooms:[
    {id:'main',icon:'⚙',label:'Operations Floor',desc:'Daily business activity',title:'Operations Floor',detail:'This operational property supports the family network and its steady flow of work.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'office',icon:'▤',label:'Control Office',desc:'Review the operation',title:'Control Office',detail:'Monitor the asset and invest in its next upgrade.',action:'MANAGE ASSET',tab:'empire'},
    {id:'dispatch',icon:'⇄',label:'Dispatch Room',desc:'Coordinate the crew',title:'Dispatch Room',detail:'Your specialists are ready for new assignments when they are not already in the field.',action:'SEND THE CREW',tab:'jobs'}
  ]}
};
const cityFacilityProfiles = {
  police:{sign:'★',subtitle:'CITY POLICE DEPARTMENT',rooms:[
    {id:'main',icon:'★',label:'Front Desk',desc:'Public safety reception',title:'Police Reception',detail:'Residents report incidents and request assistance at the district front desk.',action:'RETURN TO CITY',tab:'city'},
    {id:'office',icon:'▤',label:'Detective Office',desc:'Case files and investigations',title:'Detective Office',detail:'Investigators review reports and keep track of activity across the city.',action:'VIEW CITY',tab:'city'},
    {id:'security',icon:'◈',label:'Dispatch',desc:'Emergency response',title:'Dispatch Room',detail:'Dispatch coordinates patrols and emergency calls throughout the shared city.',action:'VIEW CITY',tab:'city'}
  ]},
  hospital:{sign:'✚',subtitle:'CITY MEDICAL CENTER',rooms:[
    {id:'main',icon:'✚',label:'Reception',desc:'Patient registration',title:'Hospital Reception',detail:'Patients arrive here for care and medical assistance.',action:'RETURN TO CITY',tab:'city'},
    {id:'security',icon:'＋',label:'Treatment Ward',desc:'Medical treatment',title:'Treatment Ward',detail:'The medical team treats injured residents and keeps the district healthy.',action:'VIEW CITY',tab:'city'},
    {id:'office',icon:'▤',label:'Administration',desc:'Hospital management',title:'Hospital Administration',detail:'Manage hospital services and public health capacity.',action:'VIEW CITY',tab:'city'}
  ]},
  city_hall:{sign:'✦',subtitle:'CITY GOVERNMENT',rooms:[
    {id:'main',icon:'✦',label:'Public Lobby',desc:'City services',title:'City Hall Lobby',detail:'The central municipal building coordinates public services and city administration.',action:'RETURN TO CITY',tab:'city'},
    {id:'office',icon:'▤',label:'Mayor Office',desc:'Municipal decisions',title:'Mayor Office',detail:'City leadership reviews development, districts and public infrastructure.',action:'VIEW CITY',tab:'city'},
    {id:'briefing',icon:'▦',label:'Council Chamber',desc:'District planning',title:'Council Chamber',detail:'Representatives discuss public works and the future of the island.',action:'VIEW CITY',tab:'city'}
  ]},
  park:{sign:'♣',subtitle:'PUBLIC CITY PARK',rooms:[
    {id:'main',icon:'♣',label:'Garden Walk',desc:'Public green space',title:'Park Garden',detail:'A quiet public green space with walking paths and benches.',action:'RETURN TO CITY',tab:'city'},
    {id:'crew',icon:'♟',label:'Community Square',desc:'Meet other residents',title:'Community Square',detail:'Players can gather here as social and community features expand.',action:'VIEW CITY',tab:'city'}
  ]},
  factory:{sign:'⚙',subtitle:'INDUSTRIAL WORKS',rooms:interiorProfiles.Operations.rooms},
  car_factory:{sign:'▰',subtitle:'AUTOMOTIVE MANUFACTURING',rooms:interiorProfiles.Operations.rooms},
  jewelry:{sign:'◇',subtitle:'JEWELRY MANUFACTURING',rooms:interiorProfiles.Business.rooms},
  fashion_brand:{sign:'✂',subtitle:'FASHION HOUSE',rooms:interiorProfiles.Business.rooms},
  office:{sign:'▤',subtitle:'CITY ADMINISTRATION',rooms:interiorProfiles.Business.rooms},
  garage:{sign:'⚒',subtitle:'MOTOR WORKS',rooms:interiorProfiles.Garage.rooms},
  warehouse:{sign:'▦',subtitle:'LOGISTICS WAREHOUSE',rooms:interiorProfiles.Warehouse.rooms},
  nightclub:{sign:'♫',subtitle:'NIGHTLIFE & ENTERTAINMENT',rooms:interiorProfiles.Nightclub.rooms},
  safehouse:{sign:'◆',subtitle:'SECURE FAMILY RESIDENCE',rooms:interiorProfiles.Safehouse.rooms}
};
function getInteriorProfile(building) {
  if(!building) return interiorProfiles.HQ;
  if(building.cityType && cityFacilityProfiles[building.cityType]) return cityFacilityProfiles[building.cityType];
  if(building.marketId==='laundromat') return {...interiorProfiles.Business,sign:'◉',subtitle:'LAUNDROMAT & SERVICE'};
  if(building.marketId==='jewelry') return {...interiorProfiles.Business,sign:'◇',subtitle:'JEWELRY WORKSHOP'};
  if(building.marketId==='car-dealer') return {...interiorProfiles.Operations,sign:'▰',subtitle:'MOTOR COMPANY'};
  if(building.marketId==='fashion') return {...interiorProfiles.Business,sign:'✂',subtitle:'TAILOR HOUSE'};
  if(building.marketId==='bank') return {...interiorProfiles.Business,sign:'＄',subtitle:'PRIVATE BANK',rooms:[
    {id:'main',icon:'＄',label:'Bank Lobby',desc:'Private client reception',title:'Private Bank Lobby',detail:'Clients meet discreetly in the lobby of your growing financial institution.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'vault',icon:'▣',label:'Main Vault',desc:'Secure family reserves',title:'Main Vault',detail:'The vault represents the strength of your legitimate financial empire. Keep expanding the business.',action:'UPGRADE BANK',tab:'empire'},
    {id:'office',icon:'▤',label:'Director Office',desc:'Manage the institution',title:'Director Office',detail:'Review the bank’s level and its contribution to your hourly income.',action:'MANAGE ASSET',tab:'empire'},
    {id:'security',icon:'◈',label:'Security Room',desc:'Monitor the premises',title:'Security Room',detail:'A secure institution depends on careful oversight and a reliable family network.',action:'CHECK FAMILY',tab:'family'}
  ]};
  if(building.name==='Nightclub') return interiorProfiles.Nightclub;
  if(building.name==='Garage') return interiorProfiles.Garage;
  if(building.name==='Safehouse') return interiorProfiles.Safehouse;
  if(building.name==='Warehouse') return interiorProfiles.Warehouse;
  return interiorProfiles[building.type] || interiorProfiles.Business;
}

function MissionScene({job,activeJob,jobNow}) {
  const progress=Math.min(100,Math.max(0,((jobNow-activeJob.startedAt)/(activeJob.endsAt-activeJob.startedAt))*100));
  const seconds=Math.max(0,Math.ceil((activeJob.endsAt-jobNow)/1000));
  const scenes={
    street:{name:'MULBERRY STREET',tag:'DENSE CITY BLOCK',objective:'Blend into the evening crowd',sky:'A narrow street lined with tenements, shopfronts and warm street lamps.'},
    car:{name:'BACK ALLEY GARAGE',tag:'VEHICLE EXTRACTION',objective:'Get the vehicle out of the district',sky:'A quiet service lane behind the neighborhood garages.'},
    protection:{name:'LITTLE ITALY · MAIN ROAD',tag:'COLLECTION ROUTE',objective:'Complete the neighborhood collection',sky:'A row of family-owned storefronts under the glow of old lamps.'},
    delivery:{name:'EAST DOCKS',tag:'NIGHT TRANSIT',objective:'Reach the drop point before sunrise',sky:'Industrial warehouses, wet pavement and distant harbor lights.'},
    surveillance:{name:'RIVAL TERRITORY',tag:'RECONNAISSANCE',objective:'Observe the rival meeting point',sky:'A dim corner overlooking a guarded rival property.'}
  };
  const scene=scenes[job?.scene]||scenes.street;
  return <section className={'mission-live mission-'+(job?.scene||'street')}>
    <div className="mission-scene-top"><div><p className="eyebrow">LIVE MISSION ENVIRONMENT</p><h3>{scene.name}</h3><span>{scene.tag}</span></div><b>{seconds}s</b></div>
    <div className="mission-art" aria-label={scene.sky}>
      <div className="mission-moon"/><div className="mission-skyline"><i/><i/><i/><i/><i/></div>
      <div className="mission-building mission-building-left"><i/><i/><i/><i/></div><div className="mission-building mission-building-right"><i/><i/><i/><i/></div>
      <div className="mission-lamp lamp-left"/><div className="mission-lamp lamp-right"/>
      <div className="mission-ground"/>
      <div className="mission-prop">{job?.scene==='car'?'▰':job?.scene==='delivery'?'▦':job?.scene==='surveillance'?'◉':job?.scene==='protection'?'◆':'♟'}</div>
      <div className="mission-agent"><i/><b/><span/></div>
      <div className="mission-scene-caption">{scene.objective}</div>
      <div className="mission-scanline"/>
    </div>
    <div className="mission-status"><span>FIELD PROGRESS</span><strong>{Math.round(progress)}%</strong><div><i style={{width:progress+'%'}}/></div></div>
    <p className="mission-scene-description">{scene.sky}</p>
  </section>;
}

const CityMap = memo(function CityMap({ buildings, selected, onSelect, plots, selectedPlot, onSelectPlot, cityStructures, residentialBuildings, onSelectResidentialBuilding, adminMode, onSelectCityLot, onVisitCityBuilding, session, profile }) {
  const host = useRef(null);
  const viewport = useRef(null);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 0.1 });
  const [iranClock, setIranClock] = useState(() => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Tehran' })));
  const isNight = iranClock.getHours() >= 19 || iranClock.getHours() < 6;
  const [cameraMode, setCameraMode] = useState('free');
  const [playerPosition, setPlayerPosition] = useState({x:1300,y:1600});
  const [playerTarget, setPlayerTarget] = useState(null);
  const [isWalking, setIsWalking] = useState(false);
  const lastPresenceAt = useRef(0);
  const [onlinePlayers, setOnlinePlayers] = useState([]);
  const presenceChannel = useRef(null);
  const presenceReady = useRef(false);
  const drag = useRef(null);
  const pointers = useRef(new Map());
  const pinch = useRef(null);
  const moveFrame = useRef(0);
  const pendingMove = useRef(null);
  const lastMoveAt = useRef(0);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const worldWidth = 7800;
  const worldHeight = 9600;
  const isIOS = typeof navigator !== 'undefined' && (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );

  function limits(zoom) {
    const rect = viewport.current?.getBoundingClientRect();
    const width = rect?.width || 390;
    const height = rect?.height || 700;
    return {
      // Pan range is based on the rendered world size, not zoom relative to 1.
      x: Math.max(0, (worldWidth * zoom - width) / 2),
      y: Math.max(0, (worldHeight * zoom - height) / 2)
    };
  }
  function pointerDown(e) {
    if (e.target.closest('button')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(pts[0].x-pts[1].x, pts[0].y-pts[1].y), zoom: view.zoom };
      drag.current = null;
    } else {
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: view.x, oy: view.y, moved: false };
    }
  }
  function pointerMove(e) {
    if (!pointers.current.has(e.pointerId)) return;
    // Coalesce high-frequency touch events into at most one map update per animation frame.
    pendingMove.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    if (moveFrame.current) return;
    moveFrame.current = requestAnimationFrame(timestamp => {
      moveFrame.current = 0;
      const next = pendingMove.current;
      pendingMove.current = null;
      if (!next || !pointers.current.has(next.id)) return;
      lastMoveAt.current = timestamp;
      pointers.current.set(next.id, { x: next.x, y: next.y });
      if (pointers.current.size === 2 && pinch.current) {
        const pts = [...pointers.current.values()];
        const distance = Math.hypot(pts[0].x-pts[1].x, pts[0].y-pts[1].y);
        setView(v => {
          const zoom = clamp(pinch.current.zoom * distance / pinch.current.distance, 0.02, 1.4);
          const max = limits(zoom);
          return { zoom, x: clamp(v.x, -max.x, max.x), y: clamp(v.y, -max.y, max.y) };
        });
      } else if (drag.current?.id === next.id) {
        const dx = next.x-drag.current.x, dy = next.y-drag.current.y;
        if (Math.abs(dx)+Math.abs(dy)>4) drag.current.moved = true;
        if (drag.current.moved) setView(v => {
          const max = limits(v.zoom);
          return { ...v, x: clamp(drag.current.ox+dx, -max.x, max.x), y: clamp(drag.current.oy+dy, -max.y, max.y) };
        });
      }
    });
  }
  function centerPlayerAt(position) {
    setView(v => {
      const x = -(position.x * 3 - worldWidth / 2) * v.zoom;
      const y = -(position.y * 3 - worldHeight / 2) * v.zoom;
      const max = limits(v.zoom);
      return {...v,x:clamp(x,-max.x,max.x),y:clamp(y,-max.y,max.y)};
    });
  }
  function pointerUp(e) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (drag.current?.id === e.pointerId) {
      const wasTap = !drag.current.moved;
      drag.current = null;
      if (wasTap && viewport.current) {
        const rect=viewport.current.getBoundingClientRect();
        const x=clamp(((e.clientX-rect.left-rect.width/2-view.x)/view.zoom+worldWidth/2)/3,120,2480);
        const y=clamp(((e.clientY-rect.top-rect.height/2-view.y)/view.zoom+worldHeight/2)/3,120,3080);
        const next={x,y};
        setPlayerTarget(next);
      }
    }
  }
  function handleMapWheel(e) {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) { zoomBy(e.deltaY < 0 ? 0.06 : -0.06); return; }
    setView(v => { const max=limits(v.zoom); const scale=e.deltaMode===1?18:e.deltaMode===2?(viewport.current?.clientHeight||600):1; return {...v,x:clamp(v.x-e.deltaX*scale,-max.x,max.x),y:clamp(v.y-e.deltaY*scale,-max.y,max.y)}; });
  }
  function zoomBy(amount) {
    setView(v => {
      const zoom = clamp(v.zoom + amount, 0.02, 1.4);
      const max = limits(zoom);
      return { zoom, x: clamp(v.x, -max.x, max.x), y: clamp(v.y, -max.y, max.y) };
    });
  }
  function stepPlayer(dx,dy) {
    const next={x:clamp((playerTarget||playerPosition).x+dx,120,2480),y:clamp((playerTarget||playerPosition).y+dy,120,3080)};
    setPlayerTarget(next);
  }

  // Desktop keyboard support: WASD / arrow keys walk; Shift increases stride.
  useEffect(() => {
    const onKeyDown = event => {
      if (event.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      const key = event.key.toLowerCase();
      const directions = {
        w:[0,-1], arrowup:[0,-1], s:[0,1], arrowdown:[0,1],
        a:[-1,0], arrowleft:[-1,0], d:[1,0], arrowright:[1,0]
      };
      const direction = directions[key];
      if (!direction) return;
      event.preventDefault();
      if (event.repeat) return;
      const stride = event.shiftKey ? 190 : 95;
      stepPlayer(direction[0]*stride,direction[1]*stride);
    };
    window.addEventListener('keydown',onKeyDown,{passive:false});
    return () => window.removeEventListener('keydown',onKeyDown);
  }, [playerTarget,playerPosition]);

  useEffect(() => {
    if(!playerTarget)return;
    const start={...playerPosition},distance=Math.hypot(playerTarget.x-start.x,playerTarget.y-start.y);
    if(distance<2){setPlayerTarget(null);setIsWalking(false);return;}
    const duration=Math.max(650,Math.min(4200,distance*15));
    let frame=0,lastPaint=0;
    setIsWalking(true);
    const animate=now=>{
      const raw=Math.min(1,(now-began)/duration);
      const eased=raw<.5?2*raw*raw:1-Math.pow(-2*raw+2,2)/2;
      const next={x:start.x+(playerTarget.x-start.x)*eased,y:start.y+(playerTarget.y-start.y)*eased};
      if(now-lastPaint>32||raw===1){
        lastPaint=now;
        setPlayerPosition(next);
        if(cameraMode==='follow')centerPlayerAt(next);
      }
      if(raw<1)frame=requestAnimationFrame(animate);
      else{setPlayerPosition(playerTarget);setPlayerTarget(null);setIsWalking(false);}
    };
    const began=performance.now();
    frame=requestAnimationFrame(animate);
    return()=>cancelAnimationFrame(frame);
  },[playerTarget]);
  useEffect(() => {
    const timer = setInterval(() => setIranClock(new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Tehran' }))), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if(!session?.user?.id) { setOnlinePlayers([]); return; }
    const channel=supabase.channel('mf-world-presence',{config:{presence:{key:session.user.id}}});
    presenceChannel.current=channel;
    presenceReady.current=false;
    channel.on('presence',{event:'sync'},()=>{
      const roster=Object.values(channel.presenceState()).flat().filter(p=>p.user_id!==session.user.id);
      setOnlinePlayers(roster);
    }).subscribe(status=>{
      if(status==='SUBSCRIBED') { presenceReady.current=true; channel.track({
        user_id:session.user.id,username:profile?.username||'PLAYER',
        x:playerPosition.x,y:playerPosition.y,updated_at:Date.now()
      }); }
    });
    return ()=>{presenceReady.current=false;presenceChannel.current=null;supabase.removeChannel(channel);};
  },[session?.user?.id,profile?.username]);
  useEffect(()=>{
    if(!presenceChannel.current||!presenceReady.current||!session?.user?.id)return;
    const now=Date.now();
    if(now-lastPresenceAt.current<450)return;
    lastPresenceAt.current=now;
    presenceChannel.current.track({
      user_id:session.user.id,username:profile?.username||'PLAYER',
      x:Math.round(playerPosition.x),y:Math.round(playerPosition.y),updated_at:now
    });
  },[playerPosition.x,playerPosition.y,profile?.username,session?.user?.id]);
  useEffect(() => {
    // Landscape-first camera: fill the playable width instead of shrinking the tall island
    // to fit its full height. Players can pan vertically and pinch-zoom into districts.
    const fitWholeIsland = () => {
      const rect = viewport.current?.getBoundingClientRect();
      if (!rect?.width || !rect?.height) return;
      const fitZoom = Math.max(rect.width / worldWidth, rect.height / worldHeight) * 0.94;
      const zoom = clamp(fitZoom, 0.02, 0.5);
      const max = limits(zoom);
      setView(v => ({ ...v, x: 0, y: clamp(0, -max.y, max.y), zoom }));
    };
    fitWholeIsland();
    const observer = typeof ResizeObserver !== 'undefined' && viewport.current
      ? new ResizeObserver(fitWholeIsland) : null;
    if (observer && viewport.current) observer.observe(viewport.current);
    window.addEventListener('resize', fitWholeIsland);
    window.addEventListener('orientationchange', fitWholeIsland);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', fitWholeIsland);
      window.removeEventListener('orientationchange', fitWholeIsland);
    };
  }, []);
  useEffect(() => () => { if (moveFrame.current) cancelAnimationFrame(moveFrame.current); }, []);

  useEffect(() => {
    // iOS Safari gets a lightweight SVG city map instead of the heavy Phaser scene.
    // This avoids allocating a large animated canvas/WebGL context on mobile Safari.
    if (typeof document !== 'undefined') return undefined;
    let cancelled = false;
    let instance = null;
    import('phaser').then(({ default: Phaser }) => {
      if (cancelled || !host.current) return;
      class CityScene extends Phaser.Scene {
        constructor() { super('city'); }
        create() {
          const g = this.add.graphics();
          g.fillStyle(0x171b19, 1); g.fillRect(0, 0, worldWidth, worldHeight);
          const diamond = (x, y, w, h, color, alpha = 1) => {
            g.fillStyle(color, alpha); g.beginPath();
            g.moveTo(x, y-h/2); g.lineTo(x+w/2, y); g.lineTo(x, y+h/2); g.lineTo(x-w/2, y); g.closePath(); g.fillPath();
          };
          const iso = (i, j) => ({ x: 1200 + (i-j)*45, y: 95 + (i+j)*24 });
          // A much larger isometric city grid with avenues, sidewalks and block surfaces.
          for (let j=0;j<55;j++) for (let i=0;i<33;i++) {
            const p=iso(i,j);
            const avenue = i===7 || i===15 || i===23 || j===6 || j===14 || j===22;
            const sidewalk = !avenue && (i===6 || i===8 || i===14 || i===16 || i===22 || i===24 || j===5 || j===7 || j===13 || j===15 || j===21 || j===23);
            const shade = (i*3+j*5)%4;
            diamond(p.x,p.y+5,94,49,0x080a08,.32);
            diamond(p.x,p.y,92,47,avenue?0x383a34:sidewalk?0x48483d:[0x30382f,0x354033,0x394135,0x333b31][shade]);
            if (avenue) {
              g.lineStyle(1,0x85816e,.28);
              g.beginPath();g.moveTo(p.x,p.y-21);g.lineTo(p.x+43,p.y);g.lineTo(p.x,p.y+21);g.lineTo(p.x-43,p.y);g.strokePath();
              if ((i===7 || i===15 || i===23) && j%2===0) {
                g.lineStyle(2,0xc0ad7a,.52);g.beginPath();g.moveTo(p.x-1,p.y-16);g.lineTo(p.x+1,p.y+16);g.strokePath();
              }
            } else {
              diamond(p.x,p.y,82,40,shade%2?0x3c4538:0x394236,.68);
            }
          }
          // Harbor canal and embankment along the eastern edge.
          g.fillStyle(0x182b31,1);g.fillRect(2160,0,240,1500);
          g.fillStyle(0x34505a,.9);g.fillRect(2160,0,10,1500);
          g.fillStyle(0x6d6956,1);g.fillRect(2170,0,18,1500);
          for(let y=35;y<3000;y+=92){
            g.lineStyle(2,0x71909a,.28);g.beginPath();g.moveTo(2200,y);g.lineTo(2380,y+26);g.strokePath();
          }
          // Harbor district: layered piers, mooring posts, cargo vessel and animated water reflections.
          const pier=(x,y,len=150)=>{
            g.fillStyle(0x171b18,1);g.fillPoints([{x,y},{x: x+len,y:y+len*.28},{x:x+len,y:y+len*.28+12},{x,y:12+y}],true);
            g.fillStyle(0x756b55,1);g.fillPoints([{x,y:y-5},{x:x+len,y:y+len*.28-5},{x:x+len,y:y+len*.28+5},{x,y}],true);
            g.lineStyle(2,0xb6a27a,.45);g.beginPath();g.moveTo(x,y-5);g.lineTo(x+len,y+len*.28-5);g.strokePath();
            for(let n=0;n<5;n++){const px=x+18+n*28,py=y+n*7;g.fillStyle(0x28251e,1);g.fillRect(px,py,5,18);}
          };
          pier(2020,310,130);pier(1980,650,175);pier(2010,1010,145);
          // Cargo ship silhouette sits in the eastern channel.
          const ship=this.add.container(2255,805);
          const hull=this.add.graphics();
          hull.fillStyle(0x080c0e,.55);hull.fillEllipse(8,22,190,42);
          hull.fillStyle(0x293b40,1);hull.fillPoints([{x:-95,y:0},{x:82,y:0},{x:66,y:26},{x:-72,y:26}],true);
          hull.fillStyle(0x9a7650,1);hull.fillRect(-48,-24,92,24);
          hull.fillStyle(0x52636a,1);hull.fillRect(48,-45,28,45);
          hull.fillStyle(0xe0c17c,.85);hull.fillRect(55,-38,7,8);
          for(let n=0;n<4;n++){hull.fillStyle([0x9b6946,0x59666a,0x85734e,0x4d5a5b][n],1);hull.fillRect(-42+n*22,-20,18,16);}
          ship.add(hull);ship.setDepth(805);
          this.tweens.add({targets:ship,y:820,duration:6200,ease:'Sine.easeInOut',yoyo:true,repeat:-1});
          // Cargo cranes on the quay.
          const crane=(x,y)=>{
            g.lineStyle(7,0x514b3d,1);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-112);g.lineTo(x+72,y-112);g.lineTo(x+72,y-22);g.strokePath();
            g.lineStyle(3,0xb69b68,.8);g.beginPath();g.moveTo(x+72,y-112);g.lineTo(x+104,y-112);g.moveTo(x+92,y-112);g.lineTo(x+92,y-54);g.strokePath();
            g.fillStyle(0xd0b477,.8);g.fillCircle(x,y-112,6);
          };
          crane(2055,290);crane(2035,950);
          const harborShimmer=this.add.graphics();
          for(let n=0;n<24;n++){const x=2195+(n%4)*48,y=90+Math.floor(n/4)*205;harborShimmer.lineStyle(2,0x9bb7b5,.13);harborShimmer.beginPath();harborShimmer.moveTo(x,y);harborShimmer.lineTo(x+18+(n%3)*8,y+3);harborShimmer.strokePath();}
          this.tweens.add({targets:harborShimmer,alpha:{from:.35,to:1},duration:2600,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
          // A green public square with paths, benches and trees.
          g.fillStyle(0x263c2b,1);g.fillRoundedRect(130,105,360,245,18);
          g.lineStyle(5,0x9b916d,.45);g.strokeRoundedRect(145,120,330,215,14);
          g.lineStyle(3,0x9a9b70,.6);g.beginPath();g.moveTo(310,125);g.lineTo(310,330);g.moveTo(150,225);g.lineTo(470,225);g.strokePath();
          const tree=(x,y,s=1)=>{g.fillStyle(0x211d16,1);g.fillRect(x-3*s,y,6*s,16*s);g.fillStyle(0x203727,1);g.fillCircle(x,y-8*s,17*s);g.fillStyle(0x496044,.85);g.fillCircle(x-6*s,y-14*s,8*s);};
          for(let y=145;y<320;y+=42) for(let x=165;x<465;x+=48) tree(x,y,.72);
          // Detailed building silhouettes with layered roofs, facades and lit windows.
          const building=(x,y,w,h,top,front,side,lit=false,floors=3)=>{
            diamond(x+12,y+27,w+48,42,0x090b08,.62);
            g.fillStyle(side,1);g.beginPath();g.moveTo(x+w/2,y-h/2);g.lineTo(x+w/2,y+h/2);g.lineTo(x+w/2,y+h/2+floors*17);g.lineTo(x+w/2,y-h/2+floors*17);g.closePath();g.fillPath();
            g.fillStyle(front,1);g.beginPath();g.moveTo(x-w/2,y-h/2);g.lineTo(x+w/2,y-h/2);g.lineTo(x+w/2,y-h/2+floors*17);g.lineTo(x-w/2,y-h/2+floors*17);g.closePath();g.fillPath();
            g.fillStyle(top,1);g.beginPath();g.moveTo(x,y-h/2-24);g.lineTo(x+w/2,y-h/2);g.lineTo(x,y+h/2-24);g.lineTo(x-w/2,y-h/2);g.closePath();g.fillPath();
            g.lineStyle(2,0xc0a36d,.7);g.beginPath();g.moveTo(x,y-h/2-24);g.lineTo(x+w/2,y-h/2);g.lineTo(x,y+h/2-24);g.lineTo(x-w/2,y-h/2);g.closePath();g.strokePath();
            for(let row=0;row<floors;row++) for(let k=0;k<Math.max(2,Math.floor(w/25));k++){
              const wx=x-w/2+12+k*22, wy=y-h/2+8+row*17;
              g.fillStyle(lit && (row+k)%2===0?0xe5c77e:0x9b9b7a,.82);g.fillRect(wx,wy,8,9);
              g.lineStyle(1,0x282820,1);g.strokeRect(wx,wy,8,9);
            }
            g.fillStyle(0x171914,1);g.fillRect(x-6,y+5,12,Math.max(10,floors*4));
          };
          // Landmark properties: exact positions align with the interactive map markers.
          building(600,450,104,68,0x806b4a,0x554633,0x393126,true,4);
          building(1752,435,112,72,0x5d5547,0x454039,0x302d28,false,4);
          building(1200,720,154,92,0x756747,0x574b34,0x383124,true,5);
          building(672,1050,98,64,0x555d50,0x3f493b,0x2d352b,false,3);
          building(1752,1035,120,78,0x6a6048,0x4c4434,0x302b22,false,4);
          // Fill the surrounding blocks with apartments, shops and workshops.
          const blocks=[
            [390,320,78,52],[820,300,88,58],[1020,350,84,54],[1450,300,94,62],[1880,350,92,60],
            [360,610,86,56],[820,590,96,62],[1040,560,82,54],[1450,610,100,66],[1880,620,92,60],
            [380,850,90,58],[900,880,96,62],[1120,920,88,58],[1450,860,100,66],[1900,870,94,62],
            [420,1190,86,56],[850,1240,94,60],[1120,1240,84,54],[1480,1230,96,62],[1880,1200,88,58]
          ];
          blocks.forEach((b,n)=>building(b[0],b[1],b[2],b[3],[0x5c5948,0x665b46,0x4c594a,0x665f4b][n%4],[0x454337,0x4b4234,0x384437,0x4c4537][n%4],[0x302f28,0x342e26,0x293329,0x343026][n%4],n%5===0,2+(n%3)));
          // Architectural pass: rooftop machinery, cornices, fire escapes and illuminated shopfronts.
          const rooftopDetail=(x,y,w)=>{
            g.fillStyle(0x171a17,.95);g.fillRect(x-w*.22,y-25,w*.44,8);
            g.fillStyle(0x777566,1);g.fillRect(x-w*.18,y-31,w*.12,6);g.fillRect(x+w*.04,y-31,w*.12,6);
            g.lineStyle(2,0xb6a477,.48);g.beginPath();g.moveTo(x-w*.48,y-23);g.lineTo(x+w*.48,y-23);g.strokePath();
            g.fillStyle(0xe4c783,.22);g.fillCircle(x+w*.34,y-12,9);
          };
          const storefront=(x,y,w,accent=0x9d7546)=>{
            g.fillStyle(0x171714,1);g.fillRect(x-w*.32,y-3,w*.64,18);
            g.fillStyle(accent,.95);g.fillRect(x-w*.34,y-7,w*.68,5);
            for(let k=0;k<4;k++){g.fillStyle(k%2?0x202923:0x9a7950,.85);g.fillRect(x-w*.3+k*w*.16,y-2,w*.13,13);}
            g.fillStyle(0xe7c982,.9);g.fillRect(x-4,y+1,8,14);
            g.fillStyle(0xf0d99c,.18);g.fillRect(x-w*.3,y-1,w*.6,14);
          };
          [
            [600,450,104],[1752,435,112],[1200,720,154],[672,1050,98],[1752,1035,120],
            [390,320,78],[820,300,88],[1020,350,84],[1450,300,94],[1880,350,92],
            [360,610,86],[820,590,96],[1040,560,82],[1450,610,100],[1880,620,92],
            [380,850,90],[900,880,96],[1120,920,88],[1450,860,100],[1900,870,94]
          ].forEach(([x,y,w],i)=>{
            rooftopDetail(x,y,w);
            if(i%2===0) storefront(x,y+18,w,[0x9d7546,0x76513e,0x65745a,0x8c7049][i%4]);
            if(i%3===1){
              const fx=x+w*.39,fy=y-7;
              g.lineStyle(2,0x827b68,.82);g.beginPath();
              g.moveTo(fx,fy-12);g.lineTo(fx,fy+42);g.moveTo(fx-8,fy+2);g.lineTo(fx+2,fy+2);
              g.moveTo(fx-8,fy+20);g.lineTo(fx+2,fy+20);g.moveTo(fx-8,fy+38);g.lineTo(fx+2,fy+38);g.strokePath();
            }
          });
          const neonSign=(x,y,label,color='#d8b778')=>this.add.text(x,y,label,{
            fontFamily:'Arial',fontSize:'10px',fontStyle:'bold',color,
            backgroundColor:'#171713',padding:{x:5,y:3},letterSpacing:1
          }).setOrigin(.5).setDepth(y+20);
          const familyNeon=neonSign(600,474,'FAMILY HQ','#e2c58d');
          const bankNeon=neonSign(1200,744,'NC BANK','#e7d19b');
          const motorNeon=neonSign(1752,459,'MOTOR WORKS','#c6d6c9');
          [familyNeon,bankNeon,motorNeon].forEach((sign,i)=>{
            sign.setShadow(0,0,i===2?'#9bbab0':'#d6a95f',12,true,true);
            this.tweens.add({targets:sign,alpha:{from:.68,to:1},duration:1750+i*430,yoyo:true,repeat:-1,ease:'Sine.easeInOut',delay:i*280});
          });
          // A slow dusk-to-night ambience cycle; landmarks and street lights remain visible above it.
          const nightWash=this.add.rectangle(worldWidth/2,worldHeight/2,worldWidth,worldHeight,0x07111b,.13).setOrigin(.5).setDepth(2);
          this.tweens.add({targets:nightWash,alpha:{from:.045,to:.22},duration:26000,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
          // Fine rain streaks add atmosphere without a costly full-screen particle emitter.
          for(let n=0;n<26;n++){
            const drop=this.add.graphics();
            drop.lineStyle(1.2,0xa9c4c7,.18+(n%4)*.045);
            drop.beginPath();drop.moveTo(0,0);drop.lineTo(5,17);drop.strokePath();
            drop.setPosition((n*173+91)%worldWidth,(n*251+43)%worldHeight).setDepth(1700);
            this.tweens.add({targets:drop,x:drop.x+95,y:drop.y+340,alpha:{from:.18,to:.42},duration:3600+(n%7)*430,repeat:-1,ease:'Linear',
              onRepeat:()=>{drop.setPosition((n*173+91)%worldWidth-80,-40-(n%5)*30);}});
          }
          // Empty lots with painted boundaries correspond to purchasable land.
          const lot=(x,y)=>{g.lineStyle(3,0xc3a36b,.65);g.beginPath();g.moveTo(x,y-43);g.lineTo(x+76,y);g.lineTo(x,y+43);g.lineTo(x-76,y);g.closePath();g.strokePath();g.lineStyle(1,0xc3a36b,.25);g.beginPath();g.moveTo(x-30,y-15);g.lineTo(x+30,y+15);g.moveTo(x+30,y-15);g.lineTo(x-30,y+15);g.strokePath();};
          [[360,645],[2040,645],[1008,1170],[1392,1170],[360,1170]].forEach(p=>lot(p[0],p[1]));
          // Street lamps and parked cars bring scale and life to the district.
          const lamp=(x,y,index=0)=>{
            g.lineStyle(3,0x9a8b68,1);g.beginPath();g.moveTo(x,y);g.lineTo(x,y-38);g.lineTo(x+10,y-43);g.strokePath();
            g.fillStyle(0xe4c783,.9);g.fillCircle(x+10,y-43,4);
            const pool=this.add.ellipse(x+7,y+5,64,25,0xe4c783,.055).setDepth(y+1);
            const halo=this.add.circle(x+10,y-43,24,0xe4c783,.12).setDepth(y-42);
            const bulb=this.add.circle(x+10,y-43,5,0xffe6a3,.8).setDepth(y-41);
            this.tweens.add({targets:pool,alpha:{from:.025,to:.085},scaleX:{from:.86,to:1.12},duration:2400+(index%3)*330,yoyo:true,repeat:-1,ease:'Sine.easeInOut',delay:index*160});
            this.tweens.add({targets:halo,alpha:{from:.045,to:.19},scale:{from:.82,to:1.16},duration:1900+(index%4)*370,yoyo:true,repeat:-1,ease:'Sine.easeInOut',delay:index*130});
            this.tweens.add({targets:bulb,alpha:{from:.62,to:1},duration:1450+(index%3)*280,yoyo:true,repeat:-1,ease:'Sine.easeInOut',delay:index*170});
          };
          [[540,250],[960,490],[1510,470],[1930,780],[820,970],[1510,1160],[1130,270],[400,760],[1800,1300]].forEach((p,i)=>lamp(p[0],p[1],i));
          const car=(x,y,color)=>{diamond(x,y,42,22,0x11120f,.9);diamond(x,y-5,36,17,color);g.fillStyle(0x9ca39a,.8);g.fillRect(x-8,y-12,16,6);};
          car(780,480,0x6c3028);car(1020,770,0x77766b);car(1480,700,0x293d48);car(520,900,0x8b744b);car(1850,980,0x6c3028);car(1320,1120,0x566b74);

          // Slow-moving street traffic adds life without obscuring the isometric city.
          const movingCar=(x,y,color,direction=1,speed=9000)=>{
            const vehicle=this.add.container(x,y);
            const body=this.add.graphics();
            body.fillStyle(0x080907,.55);body.fillEllipse(3,8,48,18);
            body.fillStyle(color,1);body.fillPoints([
              {x:-23,y:0},{x:-11,y:-10},{x:13,y:-10},{x:24,y:0},{x:13,y:10},{x:-12,y:10}
            ],true);
            body.fillStyle(0x9ca99e,.85);body.fillPoints([
              {x:-10,y:-7},{x:9,y:-7},{x:15,y:0},{x:-15,y:0}
            ],true);
            body.fillStyle(0xe4c783,.9);body.fillCircle(20,-3,2);body.fillCircle(20,3,2);
            body.fillStyle(0x8e3028,.9);body.fillCircle(-20,-3,2);body.fillCircle(-20,3,2);
            vehicle.add(body);
            vehicle.setDepth(y);
            this.tweens.add({
              targets:vehicle,x:x+direction*360,y:y+direction*190,
              duration:speed,ease:'Linear',repeat:-1,yoyo:true,
              onUpdate:()=>vehicle.setDepth(vehicle.y)
            });
          };
          movingCar(620,560,0x76513a,1,14500);
          movingCar(1510,560,0x344c55,-1,17000);
          movingCar(920,1010,0x6b302b,1,19000);
          movingCar(1740,850,0x77766b,-1,16000);

          // Pedestrians bring the sidewalks to life; each walker follows an isometric block path.
          const pedestrian=(x,y,coat,skin,pace=11000,dx=-90,dy=48)=>{
            const person=this.add.container(x,y);
            const figure=this.add.graphics();
            figure.fillStyle(0x080907,.48);figure.fillEllipse(1,8,17,8);
            figure.fillStyle(0x171714,1);figure.fillEllipse(-3,4,4,7);figure.fillEllipse(4,4,4,7);
            figure.fillStyle(coat,1);figure.fillRoundedRect(-5,-10,10,14,3);
            figure.fillStyle(0x25231e,1);figure.fillRect(-5,-3,10,3);
            figure.fillStyle(skin,1);figure.fillCircle(0,-14,4);
            figure.fillStyle(0x28251f,1);figure.fillEllipse(0,-17,9,5);
            figure.fillStyle(0xd0b887,.65);figure.fillRect(-2,-8,2,5);
            person.add(figure);person.setDepth(y+10);
            this.tweens.add({targets:person,x:x+dx,y:y+dy,duration:pace,ease:'Sine.easeInOut',repeat:-1,yoyo:true,
              onUpdate:()=>person.setDepth(person.y+10)});
          };
          const walkRoutes=[
            [iso(6,9),0x6b3930,0xb98567,12500,-90,48],
            [iso(8,17),0x465b61,0xc18d70,14800,-90,48],
            [iso(14,9),0x77704e,0xd1a27d,13200,-90,48],
            [iso(16,17),0x514b63,0xa9765d,15500,-90,48],
            [iso(22,9),0x6b5840,0xc99575,14000,-90,48],
            [iso(24,17),0x43594a,0xb98469,16000,-90,48],
            [iso(10,7),0x5d4140,0xc38f70,13800,90,48],
            [iso(19,15),0x5a625f,0xd0a17e,15200,90,48]
          ];
          walkRoutes.forEach(([p,coat,skin,pace,dx,dy])=>pedestrian(p.x,p.y,coat,skin,pace,dx,dy));

          // Warm street lamps gently breathe to create a late-night atmosphere.
          const lampGlow=this.add.graphics();
          lampGlow.fillStyle(0xe4c783,.09);
          [[550,207],[970,447],[1520,427],[1940,737],[830,927],[1520,1117],[1140,227],[410,717],[1810,1257]]
            .forEach(([x,y])=>lampGlow.fillCircle(x,y,24));
          this.tweens.add({targets:lampGlow,alpha:{from:.55,to:1},duration:2200,yoyo:true,repeat:-1,ease:'Sine.easeInOut'});
          // District labels and navigation landmarks.
          this.add.text(115,45,'LITTLE ITALY',{fontFamily:'Arial',fontSize:'25px',color:'#c0a777',letterSpacing:5});
          this.add.text(115,78,'DISTRICT 01  /  FAMILY TERRITORY',{fontFamily:'Arial',fontSize:'12px',color:'#858575',letterSpacing:3});
          this.add.text(145,385,'WASHINGTON SQUARE',{fontFamily:'Arial',fontSize:'11px',color:'#a7a17f',letterSpacing:2});
          this.add.text(2200,55,'EAST RIVER',{fontFamily:'Arial',fontSize:'16px',color:'#8da7a4',letterSpacing:4});
          this.add.text(120,1435,'NEW YORK  •  1928',{fontFamily:'Arial',fontSize:'13px',color:'#858575',letterSpacing:4});
          this.add.text(2160,1435,'NC  /  01',{fontFamily:'Arial',fontSize:'12px',color:'#8b7959',letterSpacing:3});
        }
      }
      instance = new Phaser.Game({
        type: Phaser.AUTO, width:worldWidth, height:worldHeight, parent:host.current,
        backgroundColor:'#171b19', scene:CityScene,
        scale:{mode:Phaser.Scale.NONE},
        render:{antialias:true, antialiasGL:true, pixelArt:false, roundPixels:false, transparent:false}
      });
    }).catch(err => console.error('Unable to load city renderer',err));
    return () => { cancelled=true; instance?.destroy(true); };
  }, []);

  return <div ref={viewport} className={'map-shell '+(isNight?'city-night':'city-day')} onWheel={handleMapWheel} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
    <div className="map-world" style={{ transform: 'translate(calc(-50% + '+view.x+'px), calc(-50% + '+view.y+'px)) scale('+view.zoom+')' }}>
      <div className="phaser-host" ref={host}>
        {<svg className="ios-city-map" viewBox="0 0 7800 9600" role="img" aria-label="Irregular island city map of Little Italy">
          <defs>
            <linearGradient id="ios-ground" x2="0" y2="1"><stop stopColor="#394238"/><stop offset="1" stopColor="#202720"/></linearGradient>
            <linearGradient id="ios-water" x2="0.18" y2="1"><stop stopColor="#46717a"/><stop offset=".22" stopColor="#28515e"/><stop offset=".58" stopColor="#183a48"/><stop offset="1" stopColor="#0c202c"/></linearGradient>
            <radialGradient id="ios-water-light" cx="32%" cy="28%" r="78%"><stop stopColor="#83aeb0" stopOpacity=".26"/><stop offset=".48" stopColor="#4c858c" stopOpacity=".08"/><stop offset="1" stopColor="#061923" stopOpacity=".22"/></radialGradient>
            <pattern id="ios-water-grain" width="92" height="64" patternUnits="userSpaceOnUse"><path d="M4 18q18 -5 36 0t36 0M-18 48q18 -5 36 0t36 0" fill="none" stroke="#a8c7c1" strokeWidth="1.4" opacity=".13"/></pattern>
            <linearGradient id="ios-shore-sand" x2="0" y2="1"><stop stopColor="#d6c69d"/><stop offset=".55" stopColor="#b9aa82"/><stop offset="1" stopColor="#8e9678"/></linearGradient>
            <pattern id="ios-road" width="180" height="180" patternUnits="userSpaceOnUse"><path d="M0 90H180M90 0V180" stroke="#777566" strokeWidth="3" opacity=".34"/><path d="M0 84H180M84 0V180" stroke="#171b19" strokeWidth="13" opacity=".65"/></pattern>
            <linearGradient id="ios-roof" x2="1" y2="1"><stop stopColor="#8a7652"/><stop offset="1" stopColor="#4a4939"/></linearGradient>
            <clipPath id="mf-island-clip"><path d="M520 82 C690 28 880 105 1030 76 C1190 45 1300 112 1450 82 C1620 47 1770 120 1930 102 C2150 75 2350 180 2460 365 C2525 500 2460 650 2510 820 C2560 1010 2465 1170 2500 1350 C2540 1540 2460 1710 2508 1900 C2550 2110 2430 2290 2470 2460 C2505 2660 2340 2820 2180 2910 C2010 3010 1870 2950 1700 3050 C1530 3150 1370 3060 1200 3130 C1000 3210 830 3070 650 3100 C450 3130 260 3000 170 2820 C70 2640 160 2460 105 2270 C45 2070 140 1890 90 1700 C45 1510 145 1320 90 1130 C35 940 170 770 125 590 C75 390 260 180 520 82 Z"/></clipPath>
          </defs>
          <g transform="scale(3)">

          <rect width="2600" height="3200" fill="url(#ios-water)"/>
          <rect width="2600" height="3200" fill="url(#ios-water-light)"/>
          <rect width="2600" height="3200" fill="url(#ios-water-grain)" opacity=".72"/>
          <g className="ocean-ripples" fill="none" strokeLinecap="round">
            {Array.from({length:58},(_,i)=>{
              const x=35+(i*173)%2520,y=38+(i*293)%3110,w=34+(i*19)%92;
              return <path key={'ocean-ripple-'+i} className={'ocean-ripple ripple-'+(i%4)} d={'M'+x+' '+y+'q'+(w*.42)+' -8 '+w+' 0'} stroke={i%3?'#a7c9c4':'#d2dfd0'} strokeWidth={i%4===0?3:2} opacity={.12+(i%4)*.035}/>;
            })}
          </g>
          <g clipPath="url(#mf-island-clip)">
          <rect width="2600" height="3200" fill="url(#ios-ground)"/>
          <rect width="2600" height="3200" fill="#394238"/>
          <g className="beach-zone" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M520 82 C690 28 880 105 1030 76 C1190 45 1300 112 1450 82 C1620 47 1770 120 1930 102 C2150 75 2350 180 2460 365 C2525 500 2460 650 2510 820 C2560 1010 2465 1170 2500 1350 C2540 1540 2460 1710 2508 1900 C2550 2110 2430 2290 2470 2460 C2505 2660 2340 2820 2180 2910 C2010 3010 1870 2950 1700 3050 C1530 3150 1370 3060 1200 3130 C1000 3210 830 3070 650 3100 C450 3130 260 3000 170 2820 C70 2640 160 2460 105 2270 C45 2070 140 1890 90 1700 C45 1510 145 1320 90 1130 C35 940 170 770 125 590 C75 390 260 180 520 82 Z" stroke="#bcae89" strokeWidth="34"/>
            <path d="M520 82 C690 28 880 105 1030 76 C1190 45 1300 112 1450 82 C1620 47 1770 120 1930 102 C2150 75 2350 180 2460 365 C2525 500 2460 650 2510 820 C2560 1010 2465 1170 2500 1350 C2540 1540 2460 1710 2508 1900 C2550 2110 2430 2290 2470 2460 C2505 2660 2340 2820 2180 2910 C2010 3010 1870 2950 1700 3050 C1530 3150 1370 3060 1200 3130 C1000 3210 830 3070 650 3100 C450 3130 260 3000 170 2820 C70 2640 160 2460 105 2270 C45 2070 140 1890 90 1700 C45 1510 145 1320 90 1130 C35 940 170 770 125 590 C75 390 260 180 520 82 Z" stroke="#e0d1a8" strokeWidth="20" strokeDasharray="2 5"/>
          </g>
          <g className="street-network" fill="none" strokeLinecap="butt" strokeLinejoin="miter">
            <path className="coastal-ring-road" d="M520 190 C720 125 900 190 1060 160 C1240 130 1330 190 1470 160 C1660 125 1800 190 1940 175 C2140 150 2310 270 2390 420 C2450 560 2390 700 2440 850 C2490 1040 2400 1190 2440 1360 C2480 1550 2400 1710 2445 1900 C2480 2100 2370 2260 2410 2430 C2435 2590 2290 2760 2150 2840 C1980 2940 1840 2880 1680 2980 C1510 3070 1360 2990 1200 3060 C1010 3125 850 3000 670 3035 C480 3060 310 2920 225 2770 C140 2600 220 2440 165 2260 C110 2070 205 1890 155 1700 C110 1510 205 1320 155 1130 C105 940 230 780 185 600 C140 420 310 260 520 190 Z" stroke="#202522" strokeWidth="38"/>
            <path d="M520 190 C720 125 900 190 1060 160 C1240 130 1330 190 1470 160 C1660 125 1800 190 1940 175 C2140 150 2310 270 2390 420 C2450 560 2390 700 2440 850 C2490 1040 2400 1190 2440 1360 C2480 1550 2400 1710 2445 1900 C2480 2100 2370 2260 2410 2430 C2435 2590 2290 2760 2150 2840 C1980 2940 1840 2880 1680 2980 C1510 3070 1360 2990 1200 3060 C1010 3125 850 3000 670 3035 C480 3060 310 2920 225 2770 C140 2600 220 2440 165 2260 C110 2070 205 1890 155 1700 C110 1510 205 1320 155 1130 C105 940 230 780 185 600 C140 420 310 260 520 190 Z" stroke="#414640" strokeWidth="30"/>
            <path className="town-hall-ring" d="M1080 1370H1520V1830H1080Z" stroke="#202522" strokeWidth="42"/>
            <path d="M1080 1370H1520V1830H1080Z" stroke="#414640" strokeWidth="30"/>
            {[
              {d:"M120 620H2480",k:"street"},{d:"M120 1500H2480",k:"street"},{d:"M120 2380H2450",k:"street"},
              {d:"M680 120V3070",k:"street"},{d:"M1450 120V3070",k:"street"},{d:"M2200 120V2950",k:"street"},
              {d:"M120 1050H2470",k:"alley"},{d:"M120 1950H2440",k:"alley"},
              {d:"M1050 120V3070",k:"alley"},{d:"M1850 120V2950",k:"alley"},
              {d:"M1300 120V1370",k:"street"},{d:"M1300 1830V3070",k:"street"},
              {d:"M1080 1600H120",k:"street"},{d:"M1520 1600H2480",k:"street"}
            ].map((r,i)=><g key={'orthogonal-road-'+i}>
              <path d={r.d} stroke="#202522" strokeWidth={r.k==="street"?38:24}/>
              <path d={r.d} stroke={r.k==="street"?"#414640":"#373d37"} strokeWidth={r.k==="street"?30:18}/>
              <path d={r.d} stroke="#c4b998" strokeWidth={r.k==="street"?1.4:1} strokeDasharray={r.k==="street"?"15 18":"5 14"} opacity=".62"/>
            </g>)}
            {[[680,620],[1450,620],[2200,620],[680,1500],[2200,1500],[680,2380],[1450,2380],[2200,2380],[1050,1050],[1850,1050],[1050,1950],[1850,1950]].map(([x,y],i)=><g key={'four-way-'+i} transform={'translate('+x+' '+y+')'} className="four-way-junction"><rect x="-18" y="-18" width="36" height="36" fill="#414640" stroke="#202522" strokeWidth="3"/><path d="M-13 0H13M0 -13V13" stroke="#c9bc9c" strokeWidth="1.5"/></g>)}
            {[[520,190],[2390,420],[2440,850],[2440,1360],[2445,1900],[2410,2430],[2150,2840],[1680,2980],[1200,3060],[670,3035],[225,2770],[155,1700],[185,600]].map(([x,y],i)=><g key={'coastal-tee-'+i} className="three-way-junction" transform={'translate('+x+' '+y+')'}><circle r="10" fill="#c9bc9c" stroke="#202522" strokeWidth="3"/></g>)}
          </g>
          <g className="district-labels" pointerEvents="none">
            {[
              [340,330,'OLD TOWN'],[1065,330,'LUXURY RESIDENTIAL'],[1825,330,'UPPER EAST SIDE'],
              [340,1060,'LITTLE ITALY'],[1065,1060,'DOWNTOWN'],[1825,1060,'FINANCIAL DISTRICT'],
              [340,1940,'MARKET QUARTER'],[1065,1940,'CENTRAL DISTRICT'],[1825,1940,'HARBOR VIEW'],
              [340,2780,'UNDERWORLD'],[1065,2780,'WAREHOUSE DISTRICT'],[1825,2780,'INDUSTRIAL ZONE']
            ].map(([x,y,name])=><g key={name} transform={'translate('+x+' '+y+')' } className="district-name-label">
              <text textAnchor="middle" dominantBaseline="middle">{name}</text>
            </g>)}
          </g>
            <g transform="translate(520 520)"><text textAnchor="middle" y="4" fill="#ffffff" opacity=".2" fontSize="23" letterSpacing="4">RESIDENTIAL</text></g>
            <g transform="translate(1880 2480)"><text textAnchor="middle" y="4" fill="#ffffff" opacity=".2" fontSize="23" letterSpacing="4">INDUSTRIAL</text></g>
            <g transform="translate(2250 1450)"><text textAnchor="middle" y="4" fill="#ffffff" opacity=".2" fontSize="23" letterSpacing="4">HARBOR</text></g>
            <g transform="translate(1940 520)"><text textAnchor="middle" y="4" fill="#ffffff" opacity=".2" fontSize="23" letterSpacing="4">LUXURY</text></g>
            <g transform="translate(520 2450)"><rect x="-130" y="-30" width="260" height="52" rx="8" fill="#121713" opacity=".68"/><text textAnchor="middle" y="4" fill="#c9a38d" fontSize="23" letterSpacing="4">UNDERWORLD</text></g>
          </g>
          <g className="road-markings" fill="none" stroke="#e4d8b8" strokeWidth="7" opacity=".62">
            {[620,1500,2380].map(y=><g key={'cross-h-'+y}>{[680,1450,2200].map(x=><g key={x}>{Array.from({length:7},(_,i)=><path key={i} d={'M'+(x-58+i*18)+' '+(y-28)+'v56'}/>)}</g>)}</g>)}
            {[680,1450,2200].map(x=><g key={'cross-v-'+x}>{[620,1500,2380].map(y=><g key={y}>{Array.from({length:7},(_,i)=><path key={i} d={'M'+(x-28)+' '+(y-58+i*18)+'h56'}/>)}</g>)}</g>)}
          </g>
          <g className="roadside-details" fill="none" pointerEvents="none">
            {[620,1500,2380].map(y=><g key={'curb-h-'+y}>
              <path d={'M150 '+(y-21)+'H2450 M150 '+(y+21)+'H2450'} stroke="#b4ad91" strokeWidth="2.4" opacity=".46"/>
              <path d={'M150 '+(y-25)+'H2450 M150 '+(y+25)+'H2450'} stroke="#111713" strokeWidth="2" opacity=".42"/>
            </g>)}
            {[680,1450,2200].map(x=><g key={'curb-v-'+x}>
              <path d={'M'+(x-21)+' 130V3040 M'+(x+21)+' 130V3040'} stroke="#b4ad91" strokeWidth="2.4" opacity=".42"/>
              <path d={'M'+(x-25)+' 130V3040 M'+(x+25)+' 130V3040'} stroke="#111713" strokeWidth="2" opacity=".38"/>
            </g>)}
            {[390,1120,1880].map((x,i)=><g key={'parking-bay-'+i} transform={'translate('+x+' '+([620,1500,2380][i])+')'} stroke="#c7c1a6" strokeWidth="2" opacity=".48">
              {[-44,-18,8,34].map((dx,j)=><path key={j} d={'M'+dx+' -24v-15'}/>)}
            </g>)}
          </g>
          <g className="street-benches" pointerEvents="none">
            {[[470,600],[920,1540],[1770,2420],[2100,1050],[520,2380],[2040,620]].map(([x,y],i)=><g key={'bench-'+i} transform={'translate('+x+' '+y+')'}>
              <path d="M-12 0h24v4h-24z" fill="#76573b" stroke="#c3a77b" strokeWidth="1.3"/>
              <path d="M-10 4v7m20 -7v7M-12 -4h24" stroke="#5c4936" strokeWidth="1.5"/>
              <path d="M-8 -2v-5m8 5v-5m8 5v-5" stroke="#d0b98c" strokeWidth="1"/>
            </g>)}
          </g>
          <g className="city-bus-stops" pointerEvents="none">
            {[[980,1490],[1940,2370],[460,1050]].map(([x,y],i)=><g key={'bus-stop-'+i} transform={'translate('+x+' '+y+')'}>
              <ellipse cy="12" rx="28" ry="6" fill="#0a0e0b" opacity=".42"/>
              <path d="M-27 0v-30q0 -5 5 -5h44q5 0 5 5V0" fill="#526d70" fillOpacity=".34" stroke="#a9b8aa" strokeWidth="2"/>
              <path d="M-27 -30h54" stroke="#d4c59f" strokeWidth="3"/>
              <path d="M-21 -26v24m42 -24v24" stroke="#9fb7b0" strokeWidth="1.4"/>
              <rect x="-8" y="-22" width="16" height="12" fill="#d5c69e" opacity=".8"/>
              <path d="M-12 0h24" stroke="#bca77b" strokeWidth="3"/>
            </g>)}
          </g>
          <g className="traffic-signals">
            {[[680,590],[1450,1470],[2200,2350],[1050,1020],[1850,1920]].map(([x,y],i)=><g key={'signal-'+i} transform={'translate('+x+' '+y+')'}>
              <path d="M0 0v-42" stroke="#242722" strokeWidth="7"/><rect x="-9" y="-78" width="18" height="38" rx="4" fill="#171a17" stroke="#a18b60" strokeWidth="2"/><circle cx="0" cy="-69" r="4" fill="#b84f3d"/><circle cx="0" cy="-58" r="4" fill="#c6a45f"/><circle cx="0" cy="-47" r="4" fill="#6d9a69"/>
            </g>)}
          </g>
          <g className="residential-houses">
            {Array.from({length:24},(_,iy)=>Array.from({length:24},(_,ix)=>{
              const x=225+ix*92, y=225+iy*118;
              const roadX=[680,1050,1300,1450,1850,2200].some(v=>Math.abs(x-v)<47);
              const roadY=[620,1050,1500,1600,1950,2380].some(v=>Math.abs(y-v)<48);
              const reserved=[
                [1300,1600,300],[1300,850,175],[430,900,205],[2025,900,185],[1250,2100,230],[2025,2700,190],
                [390,1300,135],[390,1700,135],[2020,1700,135],[850,2550,140],[1650,2150,145],[900,2900,145],
                [1300,330,145],[2010,350,140]
              ];
              const civicOrPark=reserved.some(([cx,cy,r])=>Math.hypot(x-cx,y-cy)<r);
              const edge=x<190||x>2440||y<170||y>3070;
              // Residential towers occupy designated empty residential lots only; hide the decorative house beneath them.
              const hasForSaleBuilding=residentialBuildings.some(b=>Math.round(Number(b.map_x)*26)===x&&Math.round(Number(b.map_y)*32)===y);
              if(roadX||roadY||civicOrPark||edge||hasForSaleBuilding)return null;
              const seed=(ix*13+iy*7)%11;
              return {x,y,seed,ix,iy,type:seed<5?"villa":seed<9?"apartment":"tower"};
            })).flat().filter(Boolean).map(h=>{
              const w=(h.type==="villa"?24:h.type==="apartment"?29:32)*1.22;
              const height=(h.type==="villa"?22:h.type==="apartment"?35:49)*1.18;
              const roof=["#746448","#625b47","#52604f","#6b5b43","#75644e","#5c6652"][h.seed%6];
              const wall=["#584638","#66503e","#4f5142","#625a4a","#735943"][h.seed%5];
              const side=["#302e27","#3b3930","#30372f","#39352c","#40352d"][h.seed%5];
              return <g key={'dense-home-'+h.ix+'-'+h.iy} transform={'translate('+h.x+' '+h.y+') scale(1.12)'} className={'home-model '+h.type}>
                <path d={'M-'+w+' 4L0 -'+(height*.48)+' '+w+' 4 0 '+(height*.48)+'Z'} fill="#101410" opacity=".42"/>
                <path d={'M-'+w+' 0L0 -'+(height*.48)+' '+w+' 0 0 '+(height*.48)+'Z'} fill={roof} stroke="#aa9568" strokeWidth="1.2"/>
                <path d={'M-'+w+' 0V'+height+'L0 '+(height+height*.48)+'V'+(height*.48)+'Z'} fill={wall} stroke="#8c7956" strokeWidth=".9"/>
                <path d={'M'+w+' 0V'+height+'L0 '+(height+height*.48)+'V'+(height*.48)+'Z'} fill={side} stroke="#8c7956" strokeWidth=".9"/>
                {h.type!=="villa"&&Array.from({length:h.type==="tower"?3:2},(_,n)=><g key={n}>
                  <path d={'M-'+(w*.72)+' '+(7+n*11)+'h6v7h-6z M-'+(w*.28)+' '+(7+n*11)+'h6v7h-6z'} fill="#e8c982" stroke="#352f25" strokeWidth=".8"/>
                  <path d={'M'+(w*.18)+' '+(7+n*11)+'h6v7h-6z M'+(w*.62)+' '+(7+n*11)+'h6v7h-6z'} fill="#d7e0d0" stroke="#34403a" strokeWidth=".7" opacity=".82"/>
                  {h.type==="tower"&&<path d={'M-'+(w*.9)+' '+(13+n*11)+'h'+(w*1.8)+'v2h-'+(w*1.8)+'z'} fill="#c3ad80" opacity=".55"/>}
                </g>)}
                {h.type==="villa"&&<g>
                  <path d="M-10 9v8m8 -5v8m9 -13v8" stroke="#e1c17d" strokeWidth="2" opacity=".72"/>
                  <path d="M-5 20h8v8h-8z" fill="#2a2922" stroke="#b69a68" strokeWidth=".8"/>
                  <path d="M-8 18h14" stroke="#c4a879" strokeWidth="1.5"/>
                </g>}
                {h.type!=="villa"&&<g className="home-balconies">
                  <path d={'M'+(w*.12)+' '+(height*.28)+'h'+(w*.7)+'v4h-'+(w*.7)+'z'} fill="#b8a47c" opacity=".75"/>
                  <path d={'M'+(w*.12)+' '+(height*.28)+'v-5m'+(w*.23)+' 5v-5m'+(w*.23)+' 5v-5m'+(w*.24)+' 5v-5'} stroke="#d4c49d" strokeWidth="1"/>
                </g>}
                {h.seed%4===0&&<g className="roof-equipment">
                  <rect x={-w*.62} y={-height*.48-7} width="9" height="7" fill="#343a34" stroke="#a89a78" strokeWidth=".8"/>
                  <path d={'M'+(w*.25)+' -'+(height*.48+3)+'v-9h7v9'} fill="#514d40" stroke="#b3a17b" strokeWidth=".8"/>
                </g>}
              </g>;
            })}
          </g>
          <g className="admin-defined-architecture">
            {cityStructures.filter(b=>['bank','police','hospital','city_hall','office','park','factory','garage','warehouse'].includes(b.building_type)).map(b=>{
              const x=Number(b.x)*26,y=Number(b.y)*32;
              const palette={
                bank:['#9a8052','#59472f','#352e24'],police:['#6b7d7a','#3e5554','#283c3d'],
                hospital:['#b2b5a5','#68756b','#3e4942'],city_hall:['#a28b62','#6d5739','#403a2b'],
                office:['#879080','#53604f','#30392f'],park:['#53734a','#345038','#203727'],
                factory:['#77756b','#4a4b43','#2c302d'],garage:['#77776c','#4d5149','#30342f'],
                warehouse:['#777064','#514b40','#302e28']
              };
              const colors=palette[b.building_type]||palette.office;
              const civicLarge=['city_hall','hospital','bank'].includes(b.building_type);
              const w=civicLarge?30:24,h=civicLarge?27:21,wall= civicLarge?37:30;
              return <g key={'admin-structure-'+b.id} transform={'translate('+x+' '+y+')'}>
                <path d={'M-'+w+' 0L0 -'+h+' '+w+' 0 0 '+h+'Z'} fill={colors[0]} stroke="#d4bd8d" strokeWidth="2"/>
                <path d={'M-'+w+' 0V'+wall+'L0 '+(wall+h*.45)+'V'+h+'Z'} fill={colors[1]} stroke="#a58d61" strokeWidth="1.5"/>
                <path d={'M'+w+' 0V'+wall+'L0 '+(wall+h*.45)+'V'+h+'Z'} fill={colors[2]} stroke="#8b7959" strokeWidth="1.5"/>
                {Array.from({length:2},(_,i)=><g key={i}>
                  <path d={'M-'+(w*.62)+' '+(8+i*12)+'h6v7h-6z M'+(w*.22)+' '+(8+i*12)+'h6v7h-6z'} fill="#e5d19c" opacity=".9"/>
                  <path d={'M'+(w*.35)+' '+(8+i*12)+'h6v7h-6z'} fill="#e5d19c" opacity=".75"/>
                </g>)}
                {b.building_type==='police'&&<path d="M-10 -19h20v7h-20z" fill="#b9d1d2" stroke="#283c3d" strokeWidth="1.5"/>}
                {b.building_type==='hospital'&&<path d="M-4 -21h8v20h-8z M-10 -15h20v8h-20z" fill="#e8e4d7"/>}
                {b.building_type==='bank'&&<path d="M-17 -9L0 -25 17 -9Z" fill="#d8c18d" stroke="#6e5938" strokeWidth="1.5"/>}
                <text x="0" y={wall+h*.45+15} textAnchor="middle" fill="#f1dfb8" fontSize="10" fontWeight="bold" stroke="#151914" strokeWidth="2.5" paintOrder="stroke">{b.display_name.toUpperCase()}</text>
              </g>;
            })}
          </g>
          <g className="residential-building-markers">
            {residentialBuildings.map((b,index)=>{
              const x=Number(b.map_x)*26,y=Number(b.map_y)*32;
              const w=30,h=34,levels=Math.min(20,Number(b.floors)||20);
              return <g key={b.id} transform={'translate('+x+' '+y+')'} className="residential-map-building"
                onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onSelectResidentialBuilding?.(b);}} role="button" tabIndex="0"
                aria-label={'Open '+b.name+' residential units'}>
                <path d={'M-'+w+' 0L0 -'+h+' '+w+' 0 0 '+h+'Z'} fill="#8a8068" stroke="#d8c49a" strokeWidth="2"/>
                <path d={'M-'+w+' 0V'+(h+levels*2)+'L0 '+(h+levels*2+18)+'V'+h+'Z'} fill="#5c5b4b" stroke="#c3a979" strokeWidth="2"/>
                <path d={'M'+w+' 0V'+(h+levels*2)+'L0 '+(h+levels*2+18)+'V'+h+'Z'} fill="#343b35" stroke="#a58d61" strokeWidth="2"/>
                {Array.from({length:Math.min(10,levels)},(_,i)=><g key={i}>
                  <path d={'M-23 '+(7+i*5)+'h7v3h-7z M-8 '+(7+i*5)+'h7v3h-7z M8 '+(7+i*5)+'h7v3h-7z'} fill="#ead39a"/>
                  <path d={'M18 '+(7+i*5)+'h5v3h-5z'} fill="#ead39a" opacity=".8"/>
                </g>)}
                <path d="M-9 -7h18v7h-18z" fill="#c5a86d" stroke="#3b3428"/>
                <text x="0" y={h+levels*2+35} textAnchor="middle" fill="#f5e4bd" fontSize="12" fontWeight="bold" stroke="#151914" strokeWidth="3" paintOrder="stroke">{b.name.toUpperCase()}</text>
                <rect x="-37" y={h+levels*2+39} width="74" height="22" rx="4" fill="#171b17" stroke="#c7aa72" strokeWidth="1.5"/>
                <text x="0" y={h+levels*2+54} textAnchor="middle" fill="#e8d4a7" fontSize="10">VIEW UNITS ↗</text>
              </g>;
            })}
          </g>
          <g transform="translate(1200 850)"><path d="M-100 10L0 -48 100 10 0 68Z" fill="#171914"/><path d="M-88 0L0 -55 88 0 0 54Z" fill="#88734d" stroke="#d4b77f" strokeWidth="4"/><path d="M-88 0V70L0 125V54Z" fill="#554633"/><path d="M88 0V70L0 125V54Z" fill="#343126"/><text x="0" y="28" fill="#f1d99e" fontSize="22" textAnchor="middle">NC BANK</text></g>
          <g transform="translate(390 1300)"><path d="M-75 0L0 -45 75 0 0 45Z" fill="#92744d" stroke="#d2b579" strokeWidth="4"/><path d="M-75 0V70L0 115V45Z" fill="#554633"/><path d="M75 0V70L0 115V45Z" fill="#302b24"/><text x="0" y="28" fill="#f1d99e" fontSize="18" textAnchor="middle">FAMILY HQ</text></g>
          <g transform="translate(2010 350)"><path d="M-75 0L0 -45 75 0 0 45Z" fill="#665b47" stroke="#bda475" strokeWidth="4"/><path d="M-75 0V70L0 115V45Z" fill="#494236"/><path d="M75 0V70L0 115V45Z" fill="#2f2c26"/><text x="0" y="28" fill="#f1d99e" fontSize="16" textAnchor="middle">MOTOR WORKS</text></g>
          <g fill="#e1c17d" opacity=".75"><circle cx="550" cy="207" r="12"/><circle cx="970" cy="447" r="12"/><circle cx="1520" cy="427" r="12"/><circle cx="1940" cy="737" r="12"/><circle cx="830" cy="927" r="12"/><circle cx="1520" cy="1117" r="12"/></g>
          <text x="115" y="65" fill="#d4bd8d" fontSize="38" letterSpacing="8">LITTLE ITALY</text>
          <text x="115" y="105" fill="#9c9988" fontSize="20" letterSpacing="4">DISTRICT 01 / FAMILY TERRITORY</text>
          <text x="120" y="1450" fill="#a49b81" fontSize="20" letterSpacing="5">NEW YORK · 1928</text>
          <g className="public-parks">
            {[
              {x:430,y:900,w:330,h:220,name:'WASHINGTON PARK'},
              {x:2025,y:900,w:300,h:210,name:'RIVERSIDE GARDENS'},
              {x:1250,y:2100,w:380,h:235,name:'LIBERTY COMMON'},
              {x:2025,y:2700,w:300,h:210,name:'MAPLEWOOD PARK'}
            ].map((p,i)=><g key={'park-'+i} transform={'translate('+p.x+' '+p.y+')'} className="premium-park">
              <rect x={-p.w/2-9} y={-p.h/2-9} width={p.w+18} height={p.h+18} rx="25" fill="#151d17" opacity=".65"/>
              <rect x={-p.w/2} y={-p.h/2} width={p.w} height={p.h} rx="22" fill="#345b37" stroke="#c1ae7b" strokeWidth="8"/>
              <rect x={-p.w/2+8} y={-p.h/2+8} width={p.w-16} height={p.h-16} rx="17" fill="#527b45" stroke="#8da36b" strokeWidth="2"/>
              <path d={'M-'+p.w*.43+' 0 C-'+p.w*.18+' -12 '+p.w*.18+' 12 '+p.w*.43+' 0 M0 -'+p.h*.4+' C-13 -'+p.h*.14+' 13 '+p.h*.14+' 0 '+p.h*.4} fill="none" stroke="#d4c59a" strokeWidth="15" strokeLinecap="round"/>
              <path d={'M-'+p.w*.43+' 0 C-'+p.w*.18+' -12 '+p.w*.18+' 12 '+p.w*.43+' 0 M0 -'+p.h*.4+' C-13 -'+p.h*.14+' 13 '+p.h*.14+' 0 '+p.h*.4} fill="none" stroke="#e9dfc1" strokeWidth="2.2" strokeDasharray="3 7" opacity=".7"/>
              <ellipse cx={p.w*.2} cy={-p.h*.19} rx="31" ry="19" fill="#275b62" stroke="#a7c8ad" strokeWidth="4"/>
              <ellipse cx={p.w*.2} cy={-p.h*.19} rx="21" ry="11" fill="#43818a" opacity=".9"/>
              <circle cx={p.w*.2} cy={-p.h*.19} r="7" fill="#c3d8ba" opacity=".85"/>
              <path d={'M'+(p.w*.2)+' '+(-p.h*.19-4)+'v-17m-7 9h14'} stroke="#e4e0c5" strokeWidth="3" strokeLinecap="round"/>
              {Array.from({length:12},(_,n)=>{
                const tx=-p.w*.39+(n%6)*p.w*.156;
                const ty=-p.h*.32+Math.floor(n/6)*p.h*.64;
                const r=13+(n%3)*3;
                return <g key={'tree-'+n} transform={'translate('+tx+' '+ty+')'} className="park-tree">
                  <ellipse cy="13" rx={r+8} ry={r*.48} fill="#102015" opacity=".55"/>
                  <path d={'M-4 11v-'+(r+13)+'h8V11'} fill="#654a32" stroke="#b08b59" strokeWidth="1.5"/>
                  <ellipse cy={-r*.58} rx={r*1.25} ry={r*.9} fill="#203c29" opacity=".75"/>
                  <circle cx="-7" cy={-r*.8} r={r*.76} fill={n%2?"#426d40":"#5a7f48"} stroke="#9caf78" strokeWidth="2"/>
                  <circle cx="8" cy={-r*.9} r={r*.8} fill={n%2?"#5b8048":"#719456"} stroke="#b0bd83" strokeWidth="1.8"/>
                  <circle cy={-r*1.42} r={r*.72} fill="#7f9d5b" stroke="#c1c995" strokeWidth="1.4"/>
                  <circle cx="-5" cy={-r*1.55} r="4" fill="#d1d9a0" opacity=".55"/>
                </g>;
              })}
              {Array.from({length:4},(_,n)=><g key={'flower-bed-'+n} transform={'translate('+(-p.w*.31+n*p.w*.2)+' '+(p.h*.27)+')'}>
                <ellipse rx="24" ry="10" fill="#2a482f" stroke="#a8a06f" strokeWidth="2"/>
                {Array.from({length:5},(_,j)=><circle key={j} cx={-15+j*7} cy={(j%2)*3-2} r="3.5" fill={j%2?'#d7b76d':'#d98e78'}/>)}
              </g>)}
              <g transform={'translate('+(-p.w*.29)+' '+(-p.h*.23)+')'} className="park-bench">
                <rect x="-18" y="-4" width="36" height="8" rx="2" fill="#8a603d" stroke="#e0c08a" strokeWidth="2"/>
                <path d="M-14 4v10m28 -10v10M-17 -8h34" stroke="#dfc18a" strokeWidth="3"/>
              </g>
              <g transform={'translate('+ (p.w*.34)+' '+(p.h*.28)+')'} className="park-lamp">
                <path d="M0 8v-31" stroke="#292c25" strokeWidth="4"/>
                <path d="M-8 -24h16l-3 -8h-10z" fill="#d7c18c" stroke="#4a4030" strokeWidth="2"/>
                <circle cy="-27" r="5" fill="#ffe6a4" opacity=".85"/>
              </g>
              <text x="0" y={p.h*.45} fill="#f0e2b7" fontSize="16" fontWeight="bold" textAnchor="middle" letterSpacing="2" stroke="#1b2a1d" strokeWidth="4" paintOrder="stroke">{p.name}</text>
            </g>)}
          </g>
          <g className="street-trees">
            {Array.from({length:30},(_,i)=>{
              const horizontal=i<18;
              const road=[620,1500,2380][Math.floor(i/6)%3];
              const x=horizontal?210+(i%6)*385:[655,705,1025,1075,1425,1475,1825,1875,2175,2225,2385,2435][i%12];
              const y=horizontal?road+(i%2?34:-34):190+(i%6)*540;
              const size=8+(i*7%7);
              return <g key={'sidewalk-tree-'+i} transform={'translate('+x+' '+y+')'}>
                <ellipse cy="5" rx={size+3} ry={size*.45} fill="#101610" opacity=".4"/>
                <path d={'M-1.5 3v-'+(size+7)+'h3V3'} fill="#594b35"/>
                <circle cy={-size*.45} r={size} fill={i%2?'#3e5a3d':'#4c6744'} stroke="#718363" strokeWidth="1.2"/>
              </g>;
            })}
          </g>
          <g className="civic-buildings">
            {[
              {x:1300,y:1600,w:210,h:145,name:'CITY HALL',kind:'civic'},
              {x:390,y:1700,w:125,h:84,name:'POLICE WEST',kind:'police'},
              {x:2020,y:1700,w:125,h:84,name:'POLICE EAST',kind:'police'},
              {x:850,y:2550,w:118,h:82,name:'ST. MARY HOSPITAL',kind:'hospital'},
              {x:1650,y:2150,w:118,h:82,name:'RIVERSIDE HOSPITAL',kind:'hospital'},
              {x:900,y:2900,w:118,h:82,name:'MERCY HOSPITAL',kind:'hospital'}
            ].map((b,i)=><g key={'civic-'+i} transform={'translate('+b.x+' '+b.y+')'}>
              <path d={'M-'+b.w/2+' 0L0 -'+b.h*.48+' '+b.w/2+' 0V'+b.h*.65+'H-'+b.w/2+'Z'} fill={b.kind==='hospital'?'#777f78':b.kind==='police'?'#596b76':'#817253'} stroke="#d2bd8c" strokeWidth="5"/>
              <path d={'M-'+b.w*.42+' 0L0 -'+b.h*.42+' '+b.w*.42+' 0'} fill="none" stroke="#e1cf9f" strokeWidth="9"/>
              {Array.from({length:5},(_,n)=><rect key={n} x={-b.w*.36+n*b.w*.17} y="14" width="15" height="28" fill="#d9c58f" opacity=".85"/>)}
              {b.kind==='hospital'?<><path d="M-12 -20h24M0 -32v24" stroke="#f4eee0" strokeWidth="12"/><path d="M-12 -20h24M0 -32v24" stroke="#a64d45" strokeWidth="5"/></>:b.kind==='police'?<text x="0" y="-20" textAnchor="middle" fill="#e5d6b3" fontSize="20">★</text>:<text x="0" y="-22" textAnchor="middle" fill="#f1dfb6" fontSize="20">✦</text>}
              <text x="0" y={b.h*.83} textAnchor="middle" fill="#f1e1bd" fontSize="14" letterSpacing="1">{b.name}</text>
            </g>)}
          </g>
          <g className="signature-building-models">
            {[
              {x:760,y:420,w:48,d:30,h:118,floors:5,kind:'brick',name:'RESIDENCE'},
              {x:1690,y:470,w:54,d:34,h:168,floors:7,kind:'glass',name:'OFFICES'},
              {x:2030,y:1260,w:58,d:38,h:142,floors:6,kind:'stone',name:'HOTEL'},
              {x:760,y:2160,w:52,d:34,h:126,floors:5,kind:'brick',name:'MARKET'},
              {x:1710,y:2550,w:62,d:40,h:154,floors:6,kind:'industrial',name:'WAREHOUSE'},
              {x:1130,y:2780,w:48,d:32,h:102,floors:4,kind:'stone',name:'APARTMENTS'},
              {x:480,y:2060,w:40,d:26,h:78,floors:3,kind:'brick',name:'TOWNHOUSES'},
              {x:2180,y:2040,w:45,d:29,h:116,floors:5,kind:'glass',name:'TOWER'}
            ].map((b,i)=>{
              const palettes={
                brick:{left:'#805744',right:'#56392f',roof:'#a87858',trim:'#d4b28a',window:'#f0c77f'},
                glass:{left:'#587b80',right:'#304e59',roof:'#91a9a1',trim:'#b7c8b8',window:'#d6e8dc'},
                stone:{left:'#8b806b',right:'#5d594d',roof:'#b2a181',trim:'#d8c7a0',window:'#e7d49c'},
                industrial:{left:'#6d6c62',right:'#454b48',roof:'#85877b',trim:'#c0b69a',window:'#e4c17d'}
              };
              const c=palettes[b.kind];
              return <g key={'signature-building-'+i} transform={'translate('+b.x+' '+b.y+')'} className={'city-building-model '+b.kind}>
                <ellipse cx="5" cy={b.h+16} rx={b.w*1.45} ry="15" fill="#080d0b" opacity=".42"/>
                <path d={'M-'+b.w+' 0L0 -'+b.d+' '+b.w+' 0 0 '+b.d+'Z'} fill={c.roof} stroke={c.trim} strokeWidth="2"/>
                <path d={'M-'+b.w+' 0V'+b.h+'L0 '+(b.h+b.d)+'V'+b.d+'Z'} fill={c.left} stroke={c.trim} strokeWidth="1.8"/>
                <path d={'M'+b.w+' 0V'+b.h+'L0 '+(b.h+b.d)+'V'+b.d+'Z'} fill={c.right} stroke={c.trim} strokeWidth="1.8"/>
                {Array.from({length:b.floors},(_,f)=><g key={'floor-'+f}>
                  <path d={'M-'+b.w+' '+(12+f*(b.h/b.floors))+'L0 '+(b.d+12+f*(b.h/b.floors))+' M'+b.w+' '+(12+f*(b.h/b.floors))+'L0 '+(b.d+12+f*(b.h/b.floors))} stroke={c.trim} strokeWidth="1.3" opacity=".5"/>
                  {[-.68,-.25].map((v,j)=><rect key={'lw-'+j} x={b.w*v-4} y={12+f*(b.h/b.floors)} width="8" height="11" rx="1" fill={c.window} stroke="#24302b" strokeWidth="1" opacity=".94"/>)}
                  {[.25,.68].map((v,j)=><rect key={'rw-'+j} x={b.w*v-4} y={12+f*(b.h/b.floors)} width="8" height="11" rx="1" fill={c.window} stroke="#24302b" strokeWidth="1" opacity=".88"/>)}
                </g>)}
                <path d={'M-'+(b.w*.7)+' -4L0 -'+(b.d+12)+' '+(b.w*.7)+' -4'} fill="none" stroke={c.trim} strokeWidth="3"/>
                <path d={'M-'+(b.w*.22)+' '+(b.h-1)+'h'+(b.w*.44)+'v'+(b.d+2)+'h-'+(b.w*.44)+'z'} fill="#242a25" stroke={c.trim} strokeWidth="1.2"/>
                <path d={'M-'+(b.w*.18)+' '+(b.h*.45)+'h'+(b.w*.36)} stroke={c.trim} strokeWidth="2" opacity=".65"/>
                {b.kind==='glass'&&<path d={'M-'+(b.w*.92)+' 12L-'+(b.w*.92)+' '+(b.h-8)+' M'+(b.w*.92)+' 12L'+(b.w*.92)+' '+(b.h-8)} stroke="#c7e0d8" strokeWidth="2" opacity=".5"/>}
                {b.kind==='industrial'&&<><rect x={-b.w*.35} y={-b.d-14} width="12" height="24" fill="#343b37"/><path d={'M-'+(b.w*.29)+' -'+(b.d+14)+'q-13 -16 0 -28q13 12 0 28'} fill="#b9c0b7" opacity=".2"/></>}
                <text x="0" y={b.h+b.d+24} textAnchor="middle" fill="#f0dfbd" fontSize="10" fontWeight="bold" stroke="#182019" strokeWidth="3" paintOrder="stroke">{b.name}</text>
              </g>;
            })}
          </g>
          <g className="city-landmarks">
            <g transform="translate(1080 560)" className="landmark-skyscraper">
              <ellipse cy="198" rx="78" ry="22" fill="#080d0b" opacity=".5"/>
              <path d="M-62 0L0 -34 62 0 0 34Z" fill="#839b91" stroke="#d5c49a" strokeWidth="2"/>
              <path d="M-62 0V160L0 194V34Z" fill="#48666a" stroke="#aebca8" strokeWidth="2"/>
              <path d="M62 0V160L0 194V34Z" fill="#2f4c53" stroke="#8ca49a" strokeWidth="2"/>
              <path d="M-48 0L-48 143M-32 -9V152M-16 -18V160M0 -27V168M16 -18V160M32 -9V152M48 0V143" stroke="#c7d9ca" strokeWidth="3" opacity=".55"/>
              {Array.from({length:9},(_,i)=><g key={i}><path d={'M-55 '+(16+i*15)+'L0 '+(45+i*15)+'L55 '+(16+i*15)} stroke="#a9c3b7" strokeWidth="1.2" opacity=".6"/><path d={'M-'+(42-i%3*3)+' '+(18+i*15)+'h7v8h-7z M'+(28-i%3*3)+' '+(26+i*15)+'h7v8h-7z'} fill="#f0d69c"/></g>)}
              <path d="M0 -34V-92M-10 -76H10" stroke="#bca879" strokeWidth="4"/>
              <path d="M-16 -34L0 -49 16 -34" fill="#9eb0a2" stroke="#d6c59b" strokeWidth="2"/>
            </g>
            <g transform="translate(560 1190)" className="landmark-church">
              <ellipse cy="96" rx="68" ry="18" fill="#080d0b" opacity=".48"/>
              <path d="M-54 0L0 -30 54 0 0 30Z" fill="#9c8867" stroke="#d7c49a" strokeWidth="2"/>
              <path d="M-54 0V72L0 102V30Z" fill="#74614a" stroke="#c6b18a" strokeWidth="2"/>
              <path d="M54 0V72L0 102V30Z" fill="#4b4b40" stroke="#a58d66" strokeWidth="2"/>
              <path d="M-28 -10V-60L0 -78 28 -60V-10Z" fill="#8e7b5a" stroke="#d3bd91" strokeWidth="2"/>
              <path d="M-28 -60L0 -82 28 -60 0 -42Z" fill="#b49b70" stroke="#e1d0a6" strokeWidth="2"/>
              <path d="M-13 -50v-15h26v15" fill="#d8c69c" stroke="#5e5140" strokeWidth="2"/>
              <path d="M0 -82V-118M-10 -106H10" stroke="#d7c69e" strokeWidth="4"/>
              <path d="M-7 20q7 -18 14 0v27H-7z" fill="#253a3c" stroke="#d2c39b" strokeWidth="2"/>
              <path d="M-39 17q8 -16 16 0v18h-16z M23 17q8 -16 16 0v18H23z" fill="#314b4b" stroke="#c8b58d" strokeWidth="2"/>
              <path d="M-12 74h24v28h-24z" fill="#342e24" stroke="#c3a77c" strokeWidth="2"/>
            </g>
            <g transform="translate(1640 1250)" className="landmark-theatre">
              <ellipse cy="72" rx="76" ry="16" fill="#080d0b" opacity=".5"/>
              <path d="M-72 0L0 -38 72 0 0 38Z" fill="#9b7952" stroke="#d8c093" strokeWidth="2"/>
              <path d="M-72 0V48L0 86V38Z" fill="#684638" stroke="#c5a578" strokeWidth="2"/>
              <path d="M72 0V48L0 86V38Z" fill="#40372f" stroke="#9e8159" strokeWidth="2"/>
              <path d="M-56 -5L0 -34 56 -5 0 24Z" fill="#513b35" stroke="#d7b77e" strokeWidth="2"/>
              <path d="M-45 0L0 24 45 0" stroke="#f0d18b" strokeWidth="4" fill="none"/>
              {Array.from({length:9},(_,i)=><circle key={i} cx={-38+i*9.5} cy={12-i%2*2} r="2.4" fill="#ffe4a4"/>)}
              <rect x="-29" y="27" width="58" height="13" rx="2" fill="#241f1b" stroke="#d7b77e" strokeWidth="1.5"/>
              <text x="0" y="37" textAnchor="middle" fill="#f5d99e" fontSize="8" letterSpacing="1.2">GRAND</text>
              <path d="M-8 50h16v36H-8z" fill="#2b2721" stroke="#b79c70" strokeWidth="1.5"/>
            </g>
            <g transform="translate(2040 2640)" className="landmark-factory">
              <ellipse cy="86" rx="90" ry="18" fill="#080d0b" opacity=".48"/>
              <path d="M-82 0L0 -34 82 0 0 34Z" fill="#77786d" stroke="#c4b596" strokeWidth="2"/>
              <path d="M-82 0V62L0 96V34Z" fill="#555a51" stroke="#a59d85" strokeWidth="2"/>
              <path d="M82 0V62L0 96V34Z" fill="#383f3a" stroke="#918c79" strokeWidth="2"/>
              <path d="M-68 -6L-42 -22 -16 -6 10 -22 36 -6 62 -22 78 -12" fill="none" stroke="#c6bca2" strokeWidth="6"/>
              <path d="M-48 -20v-62h18v62M28 -12v-88h19v88" fill="#555b55" stroke="#c0b79f" strokeWidth="2"/>
              <path d="M-43 -82q-18 -18 0 -32q18 14 0 32M37 -100q-18 -18 0 -32q18 14 0 32" fill="#c4c9bf" opacity=".2" className="factory-smoke"/>
              {Array.from({length:5},(_,i)=><rect key={i} x={-63+i*27} y={25+i%2*5} width="13" height="16" fill="#e2c17d" stroke="#343b36" strokeWidth="1"/>)}
            </g>
          </g>
          <g className="commercial-frontages">
            {[
              {x:330,y:790,w:35,h:45,wall:'#704b39',roof:'#a47b55',sign:'CAFE',awning:'#a45d49'},
              {x:940,y:820,w:39,h:52,wall:'#586a5b',roof:'#8e9a7c',sign:'MARKET',awning:'#c0a36c'},
              {x:1780,y:850,w:44,h:58,wall:'#5d6060',roof:'#8c9993',sign:'HOTEL',awning:'#6c8790'},
              {x:590,y:1850,w:40,h:50,wall:'#75533f',roof:'#a47b55',sign:'BAKERY',awning:'#b96d50'},
              {x:1640,y:2050,w:44,h:54,wall:'#5c5d53',roof:'#9b8a68',sign:'TAILOR',awning:'#637b70'},
              {x:2180,y:2800,w:48,h:60,wall:'#5a574c',roof:'#82785e',sign:'DOCKS',awning:'#6c8290'}
            ].map((b,i)=><g key={'shopfront-'+i} transform={'translate('+b.x+' '+b.y+')'} className="shopfront-model">
              <ellipse cy={b.h+12} rx={b.w*1.3} ry="8" fill="#080d0b" opacity=".48"/>
              <path d={'M-'+b.w+' 0L0 -'+(b.w*.55)+' '+b.w+' 0 0 '+(b.w*.55)+'Z'} fill={b.roof} stroke="#d1bd91" strokeWidth="1.5"/>
              <path d={'M-'+b.w+' 0V'+b.h+'L0 '+(b.h+b.w*.55)+'V'+(b.w*.55)+'Z'} fill={b.wall} stroke="#b8a17a" strokeWidth="1.4"/>
              <path d={'M'+b.w+' 0V'+b.h+'L0 '+(b.h+b.w*.55)+'V'+(b.w*.55)+'Z'} fill="#353c35" stroke="#927f5e" strokeWidth="1.4"/>
              <path d={'M-'+(b.w*.78)+' '+(b.h*.28)+'h'+(b.w*.72)+'v'+(b.h*.45)+'h-'+(b.w*.72)+'z'} fill="#263a3b" stroke="#c6b28b" strokeWidth="1.5"/>
              <path d={'M-'+(b.w*.72)+' '+(b.h*.3)+'h'+(b.w*.6)} stroke="#c5ded4" strokeWidth="2" opacity=".7"/>
              <path d={'M-'+(b.w*.82)+' '+(b.h*.25)+'h'+(b.w*.82)+'l-4 12h-'+(b.w*.78)+'z'} fill={b.awning} stroke="#e1cda5" strokeWidth="1"/>
              {Array.from({length:5},(_,n)=><path key={n} d={'M'+(-b.w*.8+n*b.w*.38)+' '+(b.h*.25)+'l-3 12'} stroke="#f0dfbd" strokeWidth="1.2" opacity=".8"/>)}
              <rect x={-b.w*.65} y={-b.w*.55-13} width={b.w*1.3} height="12" rx="2" fill="#171b17" stroke="#d1b985" strokeWidth="1"/>
              <text x="0" y={-b.w*.55-4} textAnchor="middle" fill="#f1dfbb" fontSize="8" fontWeight="bold" letterSpacing=".8">{b.sign}</text>
              <path d={'M-'+(b.w*.12)+' '+(b.h*.78)+'h'+(b.w*.24)+'v'+(b.h*.22)+'h-'+(b.w*.24)+'z'} fill="#302b24" stroke="#c2a87b" strokeWidth="1"/>
              <circle cx={b.w*.72} cy={b.h*.32} r="2.3" fill="#f6d89c"/>
            </g>)}
          </g>
          <g className="street-furniture">
            {Array.from({length:34},(_,i)=>{
              const horizontal=i<20;
              const x=horizontal?250+(i%10)*220:[650,710,1020,1080,1420,1480,1820,1880,2170,2230,2380,2440,650,710][i%14];
              const y=horizontal?[580,660,1460,1540,2340,2420][Math.floor(i/10)%6]:180+(i%10)*285;
              return <g key={'street-lamp-'+i} transform={'translate('+x+' '+y+')'} className="street-lamp-model">
                <ellipse cy="5" rx="9" ry="3" fill="#0b100c" opacity=".5"/>
                <path d="M0 2v-34q0 -5 5 -5h9" fill="none" stroke="#303832" strokeWidth="4"/>
                <path d="M9 -39h8" stroke="#a99a72" strokeWidth="3"/>
                <path d="M8 -42h10l-2 7h-6z" fill="#e7d29b" stroke="#6e644c" strokeWidth="1"/>
                <circle cx="13" cy="-38" r="10" fill="#f4d99a" opacity=".09" className="lamp-halo"/>
                <circle cx="13" cy="-38" r="2.5" fill="#ffe7ad"/>
              </g>;
            })}
          </g>
          <g className="pedestrian-crossing-signals">
            {[[680,620],[1450,1500],[2200,2380],[1050,1050],[1850,1950],[680,1500],[2200,620],[1450,2380]].map(([x,y],i)=><g key={'ped-signal-'+i} transform={'translate('+x+' '+y+')'}>
              <path d="M0 0v-28" stroke="#303832" strokeWidth="3"/>
              <rect x="-6" y="-43" width="12" height="15" rx="2" fill="#171d1b" stroke="#b5a176" strokeWidth="1.2"/>
              <circle cx="0" cy="-35.5" r="2.8" fill="#e1c17d" opacity=".9"/>
              <path d="M-2 -32h4v5h-4z" fill="#d9dfca" opacity=".8"/>
              <circle cx="0" cy="-35.5" r="7" fill="#f1d38b" opacity=".08" className="signal-halo"/>
            </g>)}
          </g>
          <g className="island-residents">
            {Array.from({length:36},(_,i)=>{
              const horizontal=i<18;
              const x=horizontal?185+(i%9)*275:[650,710,1020,1080,1275,1325,1420,1480,1820,1880,2165,2235,650,710,1020,1080,1420,1480][i%18];
              const y=horizontal?[586,654,1016,1084,1466,1534,1566,1634,1916,1984,2346,2414,580,660,2340,2420,1460,1540][i%18]:185+(i%9)*330;
              const route=horizontal?(i%2?'M0 0 H160':'M160 0 H0'):(i%2?'M0 0 V160':'M0 160 V0');
              const coat=['#80564b','#4e6870','#6c704c','#6a536e','#9a754f','#65716e'][i%6];
              return <g key={'resident-'+i} className={'sidewalk-pedestrian pedestrian-'+(i%4)} transform={'translate('+x+' '+y+')'}>
                <ellipse cy="9" rx="5" ry="2" fill="#0a0e0b" opacity=".5"/>
                <circle cy="-8" r="3.1" fill={i%5===0?'#d7b18f':'#bd9074'} stroke="#4a3a30" strokeWidth=".8"/>
                <path d="M-3 -4q3 -3 6 0l3 10h-12z" fill={coat} stroke="#202923" strokeWidth=".8"/>
                <path d="M-2 5l-2 7m6 -7l3 7" stroke="#272a26" strokeWidth="2" strokeLinecap="round"/>
                <path d="M-3 -2l-4 5m10 -5l4 5" stroke={coat} strokeWidth="2" strokeLinecap="round"/>
                {i%7===0&&<path d="M4 -1l5 5" stroke="#b99b66" strokeWidth="1.5"/>}
                <animateMotion path={route} dur={(isNight?38:22)+i%6*3+'s'} repeatCount="indefinite"/>
              </g>;
            })}
          </g>
          <g className="island-traffic">
            {[
              {p:"M120 610 H2470",t:"car"},{p:"M2470 630 H120",t:"truck"},
              {p:"M120 1490 H2470",t:"motorcycle"},{p:"M2470 1510 H120",t:"car"},
              {p:"M120 2370 H2450",t:"truck"},{p:"M2450 2390 H120",t:"motorcycle"},
              {p:"M670 120 V3060",t:"car"},{p:"M690 3060 V120",t:"motorcycle"},
              {p:"M1440 120 V3060",t:"truck"},{p:"M1460 3060 V120",t:"car"},
              {p:"M2190 120 V3000",t:"motorcycle"},{p:"M2210 3000 V120",t:"car"}
            ].map((v,i)=>{
              const color=['#8c493d','#526d77','#9a855b','#687a62','#77716a','#6e5948'][i%6];
              return <g key={'traffic-'+i} className={'road-vehicle '+v.t}>
                {v.t==='truck'?<g className="vehicle-truck">
                  <ellipse cx="1" cy="5" rx="17" ry="7" fill="#080c0b" opacity=".5"/>
                  <rect x="-15" y="-5.5" width="20" height="11" rx="1.5" fill={color} stroke="#d8c49b" strokeWidth="1"/>
                  <path d="M-13 -4h15v8h-15z" fill="#8e8c7d" opacity=".32"/>
                  <rect x="5" y="-5" width="10" height="10" rx="2" fill="#566b70" stroke="#cdbb92" strokeWidth="1"/>
                  <path d="M7 -3.5h6v7H7z" fill="#c2d3cd" opacity=".78"/>
                  <path d="M-13 -3h13M-13 0h13M-13 3h13" stroke="#e0cda7" strokeWidth=".55" opacity=".55"/>
                  <circle cx="-10" cy="-6" r="2" fill="#171a18"/><circle cx="-10" cy="6" r="2" fill="#171a18"/><circle cx="10" cy="-6" r="2" fill="#171a18"/><circle cx="10" cy="6" r="2" fill="#171a18"/>
                </g>:v.t==='motorcycle'?<g className="vehicle-motorcycle">
                  <ellipse cy="4" rx="10" ry="4" fill="#080c0b" opacity=".5"/>
                  <circle cx="-6" cy="0" r="3" fill="#171a18" stroke="#c6b58c" strokeWidth=".9"/>
                  <circle cx="7" cy="0" r="3" fill="#171a18" stroke="#c6b58c" strokeWidth=".9"/>
                  <path d="M-6 0l4 -3h6l3 3 -5 2h-5z" fill={color} stroke="#d0bd91" strokeWidth=".9"/>
                  <path d="M-1 -2.5h4l2 2.5h-7z" fill="#b4c8c2"/>
                  <circle cx="0" cy="-3.5" r="2" fill="#b78d6d"/>
                </g>:<g className="vehicle-car">
                  <ellipse cy="5" rx="17" ry="8" fill="#080c0b" opacity=".52"/>
                  <rect x="-14" y="-6.5" width="27" height="13" rx="4" fill="#171b19" stroke="#c9b78d" strokeWidth=".8"/>
                  <path d="M-13 0l3 -5h15l7 5 -5 5h-16z" fill={color} stroke="#d0bd91" strokeWidth="1"/>
                  <path d="M-6 -3.8h9l5 3.8H-10z" fill="#b9cbc5" stroke="#394c4a" strokeWidth=".7"/>
                  <path d="M-7 3.7h11l4 -3.7H-11z" fill="#6e7b78" opacity=".62"/>
                  <path d="M-11 -4h4v8h-4zM8 -3h2v6H8z" fill="#e1c17d" opacity=".65"/>
                  <circle cx="-8" cy="-6" r="2.1" fill="#111514"/><circle cx="-8" cy="6" r="2.1" fill="#111514"/><circle cx="8" cy="-6" r="2.1" fill="#111514"/><circle cx="8" cy="6" r="2.1" fill="#111514"/>
                </g>}
                <circle className="vehicle-headlight" cx="12" cy="-2.2" r="1.5" fill="#fff0bd"/><circle className="vehicle-headlight" cx="12" cy="2.2" r="1.5" fill="#fff0bd"/>
                <circle className="vehicle-taillight" cx="-12" cy="-2.2" r="1.2" fill="#e36b55"/><circle className="vehicle-taillight" cx="-12" cy="2.2" r="1.2" fill="#e36b55"/>
                <animateMotion path={v.p} rotate="auto" dur={(isNight?58+i%3*9:30+i%3*5)+'s'} repeatCount="indefinite"/>
              </g>;
            })}
          </g>
          <g className="street-glows">
            {Array.from({length:18},(_,i)=>{
              const x=240+(i%5)*430,y=1620+Math.floor(i/5)*360;
              return <g key={'south-lamp-'+i} transform={'translate('+x+' '+y+')'}>
                <circle className="street-glow" r="44" fill="#e7c77f" opacity=".08"/>
                <path d="M0 0v-48l12 -7" stroke="#9b8a65" strokeWidth="4" fill="none"/>
                <circle className="lamp-core" cx="12" cy="-55" r="6" fill="#ffe5a0"/>
              </g>;
            })}
          </g>
          <g className="roof-steam">
            {[0,1,2,3,4,5].map(i=><g key={'steam-'+i} transform={'translate('+(520+i*340)+' '+(1660+(i%3)*340)+')'}>
              <path d="M-9 0v-25h18v25" fill="#242923" stroke="#8c8063" strokeWidth="3"/>
              <circle className="steam-puff puff-a" cx="-2" cy="-31" r="8" fill="#c6c7bd"/>
              <circle className="steam-puff puff-b" cx="5" cy="-47" r="10" fill="#c6c7bd"/>
            </g>)}
          </g>
          <text x="115" y="3010" fill="#d4bd8d" fontSize="38" letterSpacing="8">LOWER MANHATTAN</text>
          <text x="115" y="3050" fill="#9c9988" fontSize="20" letterSpacing="4">DISTRICT 02 / INDUSTRIAL QUARTER</text>
          <g className="coastal-surf" fill="none" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
            <path d="M520 82 C690 28 880 105 1030 76 C1190 45 1300 112 1450 82 C1620 47 1770 120 1930 102 C2150 75 2350 180 2460 365 C2525 500 2460 650 2510 820 C2560 1010 2465 1170 2500 1350 C2540 1540 2460 1710 2508 1900 C2550 2110 2430 2290 2470 2460 C2505 2660 2340 2820 2180 2910 C2010 3010 1870 2950 1700 3050 C1530 3150 1370 3060 1200 3130 C1000 3210 830 3070 650 3100 C450 3130 260 3000 170 2820 C70 2640 160 2460 105 2270 C45 2070 140 1890 90 1700 C45 1510 145 1320 90 1130 C35 940 170 770 125 590 C75 390 260 180 520 82 Z" stroke="#e7e1c8" strokeWidth="30" opacity=".23"/>
            <path className="surf-foam surf-foam-wide" d="M520 82 C690 28 880 105 1030 76 C1190 45 1300 112 1450 82 C1620 47 1770 120 1930 102 C2150 75 2350 180 2460 365 C2525 500 2460 650 2510 820 C2560 1010 2465 1170 2500 1350 C2540 1540 2460 1710 2508 1900 C2550 2110 2430 2290 2470 2460 C2505 2660 2340 2820 2180 2910 C2010 3010 1870 2950 1700 3050 C1530 3150 1370 3060 1200 3130 C1000 3210 830 3070 650 3100 C450 3130 260 3000 170 2820 C70 2640 160 2460 105 2270 C45 2070 140 1890 90 1700 C45 1510 145 1320 90 1130 C35 940 170 770 125 590 C75 390 260 180 520 82 Z" stroke="#e7f0df" strokeWidth="18" strokeDasharray="52 38" opacity=".68"/>
            <path className="surf-foam surf-foam-fine" d="M520 82 C690 28 880 105 1030 76 C1190 45 1300 112 1450 82 C1620 47 1770 120 1930 102 C2150 75 2350 180 2460 365 C2525 500 2460 650 2510 820 C2560 1010 2465 1170 2500 1350 C2540 1540 2460 1710 2508 1900 C2550 2110 2430 2290 2470 2460 C2505 2660 2340 2820 2180 2910 C2010 3010 1870 2950 1700 3050 C1530 3150 1370 3060 1200 3130 C1000 3210 830 3070 650 3100 C450 3130 260 3000 170 2820 C70 2640 160 2460 105 2270 C45 2070 140 1890 90 1700 C45 1510 145 1320 90 1130 C35 940 170 770 125 590 C75 390 260 180 520 82 Z" stroke="#ffffff" strokeWidth="7" strokeDasharray="13 27" opacity=".8"/>
            <path className="shore-shimmer" d="M520 82 C690 28 880 105 1030 76 C1190 45 1300 112 1450 82 C1620 47 1770 120 1930 102 C2150 75 2350 180 2460 365 C2525 500 2460 650 2510 820 C2560 1010 2465 1170 2500 1350 C2540 1540 2460 1710 2508 1900 C2550 2110 2430 2290 2470 2460 C2505 2660 2340 2820 2180 2910 C2010 3010 1870 2950 1700 3050 C1530 3150 1370 3060 1200 3130 C1000 3210 830 3070 650 3100 C450 3130 260 3000 170 2820 C70 2640 160 2460 105 2270 C45 2070 140 1890 90 1700 C45 1510 145 1320 90 1130 C35 940 170 770 125 590 C75 390 260 180 520 82 Z" stroke="#9fc6c1" strokeWidth="38" strokeDasharray="2 66" opacity=".4"/>
          </g>
          <g className="waterfront-details" pointerEvents="none">
            {[[2390,1040],[2430,1500],[2390,2080]].map(([x,y],i)=><g key={'pier-detail-'+i} transform={'translate('+x+' '+y+')'}>
              <path d="M0 0l72 -28 0 22 -72 28z" fill="#4d4a3d" stroke="#c0a77a" strokeWidth="2"/>
              {Array.from({length:6},(_,n)=><path key={n} d={'M'+(n*11)+' '+(-n*4)+'l0 17'} stroke="#b69a6d" strokeWidth="2" opacity=".8"/>)}
              <path d="M-5 -4l82 -31" stroke="#dfca9e" strokeWidth="3"/>
              <circle cx="7" cy="-2" r="4" fill="#272d29" stroke="#c1ab7f" strokeWidth="1.5"/>
              <circle cx="62" cy="-24" r="4" fill="#272d29" stroke="#c1ab7f" strokeWidth="1.5"/>
            </g>)}
          </g>
          <g className="shore-rocks" pointerEvents="none">
            {[[265,360],[2350,460],[2470,820],[2480,1130],[2470,1760],[2440,2220],[2260,2820],[1960,2990],[1550,3080],[920,3085],[420,3020],[180,2710],[115,2260],[130,1780],[125,1250],[175,820]].map(([x,y],i)=><g key={'shore-rock-'+i} transform={'translate('+x+' '+y+')'}>
              <ellipse cy="5" rx={8+i%4*3} ry={4+i%3*2} fill="#07151a" opacity=".45"/>
              <ellipse cy="0" rx={7+i%4*3} ry={4+i%3*2} fill={i%2?'#777c70':'#8d8b79'} stroke="#b4ad91" strokeWidth="1.2"/>
              <path d={'M-'+(4+i%3*2)+' -1q3 -5 '+(8+i%3*2)+' -1'} stroke="#d2c9aa" strokeWidth="1.2" opacity=".6" fill="none"/>
            </g>)}
          </g>
          </g>
          
</svg>}
      </div>
      <div className="map-buildings">
        {cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).map(b => <button key={b.id} className={'shared-city-building type-'+b.building_type} style={{left:b.x+'%',top:b.y+'%'}} title={b.display_name} onClick={()=>adminMode?onSelectCityLot({x:b.x*26,y:b.y*32,record:b}):onVisitCityBuilding(b)}><span>{({bank:'＄',police:'★',hospital:'✚',city_hall:'✦',office:'▤',park:'♣',factory:'⚙',garage:'⚒',nightclub:'♫',warehouse:'▦',jewelry:'◇',car_factory:'▰',fashion_brand:'✂',safehouse:'◆',tower:'▥',apartment:'▤',residential:'⌂'})[b.building_type]||'⌂'}</span><small>{b.display_name}</small></button>)}
        {adminMode && [
          {x:1300,y:1600},{x:390,y:1700},{x:2020,y:1700},{x:850,y:2550},{x:1650,y:2150},{x:900,y:2900},
          {x:1200,y:850},{x:390,y:1300},{x:2010,y:350},{x:430,y:900},{x:2025,y:900},{x:1250,y:2100},{x:2025,y:2700}
        ].filter(p=>!cityStructures.some(b=>Math.abs(Number(b.x)-Number((p.x/2600*100).toFixed(3)))<.01&&Math.abs(Number(b.y)-Number((p.y/3200*100).toFixed(3)))<.01)).map((p,i)=><button key={'admin-special-'+i} className="admin-building-hit admin-special-hit" style={{left:(p.x/2600*100)+'%',top:(p.y/3200*100)+'%'}} onClick={()=>onSelectCityLot({x:p.x,y:p.y,record:null})} aria-label="Assign civic or landmark building type"><span>＋</span></button>)}
        {plots.filter(p => !p.built).map(p => <button key={p.id} className={'land-plot '+(p.owned ? 'owned ' : '')+(selectedPlot === p.id ? 'chosen' : '')} style={{ left: (p.x / 2600 * 100) + '%', top: (p.y / 3200 * 100) + '%' }} onClick={() => onSelectPlot(p.id)}><span>{p.owned ? '⌂' : '+'}</span><small>{p.owned ? 'OWNED LAND' : 'FOR SALE'}</small></button>)}
        {buildings.map(b => <button key={b.id} className={'building '+(selected === b.id ? 'chosen' : '')} style={{ left: b.x + '%', top: b.y + '%' }} onClick={() => onSelect(b.id)}>
          <span className="building-icon">{b.icon}</span><span className="building-label">{b.name}</span>
        </button>)}
        <div className="player-presence-layer">
          <div className={'player-map-marker '+(isWalking?'is-walking':'')} style={{left:(playerPosition.x/2600*100)+'%',top:(playerPosition.y/3200*100)+'%'}}><span>{(profile?.username||'P').slice(0,1).toUpperCase()}</span><small>{profile?.username||'YOU'}</small></div>
          {onlinePlayers.map((p,i)=><div key={p.user_id||i} className="player-map-marker other-player" style={{left:(Number(p.x)/2600*100)+'%',top:(Number(p.y)/3200*100)+'%'}}><span>{String(p.username||'P').slice(0,1).toUpperCase()}</span><small>{p.username||'PLAYER'}</small></div>)}
        </div>
      </div>
    </div>
    <div className="map-clock" aria-label="Iran local time"><span>IRAN</span><b>{iranClock.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</b></div>
    <div className="map-compass">N ↑</div>
    <div className="map-controls"><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(.12)} aria-label="Zoom in">+</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(-.12)} aria-label="Zoom out">−</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => {const rect=viewport.current?.getBoundingClientRect();if(rect){const zoom=clamp(Math.min(rect.width/worldWidth,rect.height/worldHeight)*.96,.02,.5);setView({x:0,y:0,zoom});}}} aria-label="Fit island">⌖</button><button type="button" className={cameraMode==='follow'?'camera-active':''} onPointerDown={e=>e.stopPropagation()} onClick={()=>{const next=cameraMode==='follow'?'free':'follow';setCameraMode(next);if(next==='follow')centerPlayerAt(playerPosition);}} aria-label="Toggle follow camera">{cameraMode==='follow'?'◎':'◉'}</button></div>
    <div className="map-hint">{cameraMode==='follow'?'FOLLOW CAMERA · TAP A ROAD TO MOVE':'FREE CAMERA · TAP A ROAD TO MOVE'} <span className="desktop-move-hint">· WASD / ARROWS · SHIFT SPRINT</span></div>
    <div className="player-walk-pad" aria-label="Character movement controls">
      <button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>stepPlayer(0,-95)} aria-label="Walk north">▲</button>
      <div><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>stepPlayer(-85,0)} aria-label="Walk west">◀</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>stepPlayer(85,0)} aria-label="Walk east">▶</button></div>
      <button type="button" onPointerDown={e=>e.stopPropagation()} onClick={()=>stepPlayer(0,95)} aria-label="Walk south">▼</button>
    </div>
  </div>;
});
function ProfilePanel({profile,session,cash,buildings,ownedPropertyValue,usernameDraft,setUsernameDraft,saveUsername,profileBusy,profileMessage,setProfileMessage,language,languageDraft,onChangeLanguage,languageBusy}) {
  const netWorth=Number(cash||0)+Number(ownedPropertyValue||0);
  const joined=profile?.created_at||session?.user?.created_at;
  return <div className="mf-profile-content">
    <div className="mf-profile-stats">
      <div className="mf-profile-stat"><span>BALANCE</span><strong>$ {Number(cash||0).toLocaleString('en-US')}</strong></div>
      <div className="mf-profile-stat"><span>TOTAL NET WORTH*</span><strong>$ {netWorth.toLocaleString('en-US')}</strong></div>
      <div className="mf-profile-stat"><span>IN-GAME ADDRESS</span><strong>LITTLE ITALY DISTRICT</strong></div>
      <div className="mf-profile-stat"><span>JOINED THE CITY</span><strong>{joined?new Date(joined).toLocaleDateString():'—'}</strong></div>
    </div>
    <p className="mf-profile-note">*Estimated from cash and owned residential units. Other asset valuations are not included yet.</p>
    <div className="mf-profile-field"><label>CHANGE USERNAME</label><input value={usernameDraft} maxLength={24} onChange={e=>setUsernameDraft(e.target.value)} placeholder="3–24 letters, numbers or underscore"/><button disabled={profileBusy} onClick={saveUsername}>{profileBusy?'SAVING...':'SAVE USERNAME'}</button></div>
    <div className="mf-section-title">ACCOUNT SETTINGS</div>
    <div className="mf-profile-field"><label htmlFor="nexora-language">GAME LANGUAGE</label><select id="nexora-language" value={languageDraft} onChange={e=>onChangeLanguage(e.target.value)} disabled={languageBusy}>{supportedLanguages.map(item=><option key={item.code} value={item.code}>{item.label}</option>)}</select><button className="language-apply-button" type="button" onClick={()=>onChangeLanguage('APPLY')} disabled={languageBusy||languageDraft===language}>{languageBusy?'SAVING...':'APPLY LANGUAGE'}</button><p className="mf-profile-note">انتخاب زبان پس از تأیید ذخیره می‌شود و رابط بازی به‌روزرسانی خواهد شد.</p></div>
    <div className="mf-list-row"><b>Login email</b><span>{session?.user?.email||'Not available'}</span></div>
    <div className="mf-list-row"><b>Password</b><span>Managed by secure sign-in</span></div>
    <div className="mf-section-title">CONNECTED ACCOUNTS</div>
    <div className="mf-list-row"><b>Email account</b><span>{session?.user?.email?'CONNECTED':'NOT CONNECTED'}</span></div>
    <p className="mf-profile-note">No external social account is connected to this game profile.</p>
    <div className="mf-section-title">ACCOUNT DELETION</div>
    <p className="mf-danger-note">Account deletion requires a secure server-side process so your login and saved data are removed together.</p><button className="mf-delete-disabled" disabled>DELETE ACCOUNT · NOT AVAILABLE YET</button>
    {profileMessage&&<p className="mf-message">{profileMessage}</p>}
  </div>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(() => window.location.hash.includes('type=recovery'));
  const [profile, setProfile] = useState(null);
  const [language,setLanguage]=useState('en'), [languageDraft,setLanguageDraft]=useState('en'), [languageBusy,setLanguageBusy]=useState(false);
  const translationOriginals=useRef({text:new WeakMap(),attrs:new WeakMap()});
  useEffect(()=>{
    document.documentElement.lang=language;
    document.documentElement.dir=['fa','ar'].includes(language)?'rtl':'ltr';
    const applyTranslations=()=>{
      if(language!=='fa')return;
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      let node;
      while((node=walker.nextNode())){
        if(node.parentElement?.closest('script,style,textarea,input,select,option,[data-no-translate]'))continue;
        const originals=translationOriginals.current.text;
        if(!originals.has(node))originals.set(node,node.nodeValue||'');
        const source=originals.get(node);
        const translated=language==='fa'?translateText(source):source;
        if(translated!==node.nodeValue)node.nodeValue=translated;
      }
      document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>{
        for(const attr of ['placeholder','aria-label','title']){
          const key=attr;
          let saved=translationOriginals.current.attrs.get(el);
          if(!saved){saved={};translationOriginals.current.attrs.set(el,saved);}
          const current=el.getAttribute(attr);
          if(current&&!Object.prototype.hasOwnProperty.call(saved,key))saved[key]=current;
          const source=saved[key];
          if(source){const translated=language==='fa'?translateText(source):source;if(translated!==current)el.setAttribute(attr,translated);}
        }
      });
    };
    applyTranslations();
    if(language==='fa'){
      const observer=new MutationObserver(()=>applyTranslations());
      observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
      return ()=>observer.disconnect();
    }
  },[language]);
  const [profileOpen,setProfileOpen]=useState(false), [profileTab,setProfileTab]=useState('profile');
  const [ownedPropertyValue,setOwnedPropertyValue]=useState(0);
  const [usernameDraft,setUsernameDraft]=useState(''), [profileBusy,setProfileBusy]=useState(false), [profileMessage,setProfileMessage]=useState('');
  const [friends,setFriends]=useState([]), [friendRequests,setFriendRequests]=useState([]), [sentFriendRequests,setSentFriendRequests]=useState([]), [friendSearch,setFriendSearch]=useState(''), [friendResults,setFriendResults]=useState([]);
  const [familyJoinRequests,setFamilyJoinRequests]=useState([]);
  const [chatOpen,setChatOpen]=useState(false), [chatTab,setChatTab]=useState('global'), [chatMessages,setChatMessages]=useState([]), [chatDraft,setChatDraft]=useState(''), [chatBusy,setChatBusy]=useState(false);
  const [isCityAdmin, setIsCityAdmin] = useState(false);
  const [adminEditing, setAdminEditing] = useState(false);
  const [cityStructures, setCityStructures] = useState([]);
  const [cityEditor, setCityEditor] = useState(null);
  const [cityEditorType, setCityEditorType] = useState('police');
  const [cityEditorName, setCityEditorName] = useState('');
  const [cityEditorBusy, setCityEditorBusy] = useState(false);
  const [inflationSettings,setInflationSettings]=useState(null);
  const [inflationHistory,setInflationHistory]=useState([]);
  const [inflationRateDraft,setInflationRateDraft]=useState('');
  const [inflationBusy,setInflationBusy]=useState(false);
  const [inflationMessage,setInflationMessage]=useState('');
  const [inflationConfigDraft,setInflationConfigDraft]=useState({});
  const [conversionFeeDraft,setConversionFeeDraft]=useState('');
  const [conversionFeeMessage,setConversionFeeMessage]=useState('');
  const [taxiDailyBaseDraft,setTaxiDailyBaseDraft]=useState('');
  const [taxiRideFareDraft,setTaxiRideFareDraft]=useState('');
  const [taxiRateMessage,setTaxiRateMessage]=useState('');
  const inflationConfigFields=[
    ['base_monthly_rate','Base monthly rate (%)'],['issuance_weight','Net issuance weight'],
    ['velocity_weight','Money velocity weight'],['price_weight','Traded price index weight'],
    ['target_velocity','Target monthly velocity proxy'],['min_monthly_rate','Minimum monthly rate (%)'],
    ['max_monthly_rate','Maximum monthly rate (%)'],['max_change_per_period','Maximum rate change per month (%)'],
    ['min_transaction_count','Minimum ledger transactions'],['min_active_wallet_count','Minimum active wallets'],
    ['min_price_observations','Minimum traded-price records']
  ];
  // Admin assigns public/civic functions only. Player-owned homes and businesses stay personal assets.
  const cityBuildingTypes = [
    ['bank','Public Bank'],['police','Police Station'],['hospital','Hospital'],['city_hall','City Hall'],
    ['office','Public Administration'],['park','Public Park'],['factory','Municipal / Industrial Facility'],
    ['garage','Public Garage'],['warehouse','Public Warehouse']
  ];
  const [networkFamily,setNetworkFamily]=useState(null), [networkMembers,setNetworkMembers]=useState([]), [familyDirectory,setFamilyDirectory]=useState([]), [familyRankings,setFamilyRankings]=useState([]), [familyBattles,setFamilyBattles]=useState([]), [familyQuery,setFamilyQuery]=useState(''), [familyNotice,setFamilyNotice]=useState('Create a family or find one to join.');
  const [criminalOrgStatus,setCriminalOrgStatus]=useState(null), [familySpecialtyDraft,setFamilySpecialtyDraft]=useState('theft'), [criminalOrgBusy,setCriminalOrgBusy]=useState(false);
  const [saveReady, setSaveReady] = useState(false);
  const [tab, setTab] = useState('city');
  const [selected, setSelected] = useState(null);
  const [cash, setCash] = useState(500);
  const [economyMode, setEconomyMode] = useState('legacy');
  const [respect, setRespect] = useState(0);
  const [buildings, setBuildings] = useState(initialBuildings);
  const [landPlots, setLandPlots] = useState([{id:1,x:15,y:38,owned:false,built:false},{id:2,x:78,y:38,owned:false,built:false},{id:3,x:49,y:58,owned:false,built:false},{id:4,x:64,y:58,owned:false,built:false},{id:5,x:15,y:78,owned:false,built:false}]);
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [propertyDetailsOpen, setPropertyDetailsOpen] = useState(false);
  const [residentialBuildings, setResidentialBuildings] = useState([]);
  const [selectedResidentialBuilding, setSelectedResidentialBuilding] = useState(null);
  const [selectedCityStructure, setSelectedCityStructure] = useState(null);
  const [residentialUnits, setResidentialUnits] = useState([]);
  const [showResidentialOwners, setShowResidentialOwners] = useState(false);
  const [residentialBusy, setResidentialBusy] = useState(false);
  const [territories, setTerritories] = useState([{id:'docks',name:'The Old Docks',rival:'Harbor Kings',defense:42,requiredRespect:20,cost:1500,reward:1800,respectReward:12,income:90,controlled:false},{id:'market',name:'Central Market',rival:'Red Crown',defense:85,requiredRespect:55,cost:5000,reward:6500,respectReward:25,income:260,controlled:false},{id:'uptown',name:'Uptown Heights',rival:'The Black Hand',defense:160,requiredRespect:110,cost:15000,reward:18000,respectReward:55,income:750,controlled:false}]);
  const [territoryOperation, setTerritoryOperation] = useState(null);
  const [pendingRaid, setPendingRaid] = useState(null);
  const [activeFamilyBattle, setActiveFamilyBattle] = useState(null);
  const [selectedBattleMembers, setSelectedBattleMembers] = useState([]);
  const [battleHistory, setBattleHistory] = useState([]);
  const [notice, setNotice] = useState('Welcome home, Don. Your empire starts here.');
  const [activeJob, setActiveJob] = useState(null);
  const [career, setCareer] = useState(null);
  const [careerPreview, setCareerPreview] = useState(null);
  const [secondaryCareer, setSecondaryCareer] = useState(null);
  const [careerPayAt, setCareerPayAt] = useState(Date.now());
  const [crimeCooldowns, setCrimeCooldowns] = useState({});
  const [crimeArrests, setCrimeArrests] = useState(0);
  const [jailUntil, setJailUntil] = useState(0);
  const [criminalRecord, setCriminalRecord] = useState(false);
  const [jobSubTab, setJobSubTab] = useState('career');
  const [taxiVehicles,setTaxiVehicles]=useState([]);
  const [taxiFleet,setTaxiFleet]=useState([]);
  const [taxiCompany,setTaxiCompany]=useState(false);
  const [taxiModelDraft,setTaxiModelDraft]=useState('');
  const [taxiPlateDraft,setTaxiPlateDraft]=useState('');
  const [taxiBusy,setTaxiBusy]=useState(false);
  const [taxiContracts,setTaxiContracts]=useState([]);
  const [taxiTargetCompany,setTaxiTargetCompany]=useState('');
  const [taxiSelectedVehicle,setTaxiSelectedVehicle]=useState('');
  const [taxiDailyRent,setTaxiDailyRent]=useState('');
  const [taxiDuration,setTaxiDuration]=useState('30');
  const [realEstateUnits,setRealEstateUnits]=useState([]);
  const [realEstateAgents,setRealEstateAgents]=useState([]);
  const [realEstateListings,setRealEstateListings]=useState([]);
  const [realEstateUnitId,setRealEstateUnitId]=useState('');
  const [realEstateAgentId,setRealEstateAgentId]=useState('');
  const [realEstatePrice,setRealEstatePrice]=useState('');
  const [realEstateBusy,setRealEstateBusy]=useState(false);
  const [realEstateMyAgency,setRealEstateMyAgency]=useState(false);
  const [specialtyTask, setSpecialtyTask] = useState(null);
  const [claimedSpecialtyTask, setClaimedSpecialtyTask] = useState(null);
  const [policeAlerts, setPoliceAlerts] = useState([]);
  const [specialtyBusy, setSpecialtyBusy] = useState(false);
  const [familyMembers, setFamilyMembers] = useState([]);
  const [jobNow, setJobNow] = useState(Date.now());
  const [incomeCollectedAt, setIncomeCollectedAt] = useState(Date.now());
  const [insideBuilding, setInsideBuilding] = useState(null);
  const [interiorRoom, setInteriorRoom] = useState('main');
  const handleMapSelect = useCallback(id => { setSelected(id); setSelectedPlot(null); setSelectedResidentialBuilding(null); setSelectedCityStructure(null); setPropertyDetailsOpen(true); }, []);
  const handlePlotSelect = useCallback(id => { setSelected(null); setSelectedPlot(id); setSelectedResidentialBuilding(null); setSelectedCityStructure(null); setPropertyDetailsOpen(true); }, []);
  const openSharedCityStructure = useCallback(building => {
    setSelected(null); setSelectedPlot(null); setSelectedResidentialBuilding(null);
    setSelectedCityStructure(building); setPropertyDetailsOpen(true); setInsideBuilding(null);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) console.error('Session check failed:', error.message);
      setSession(data?.session ?? null);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      setSession(nextSession ?? null);
      if (!nextSession) {
        setProfile(null);
        setSaveReady(false);
      }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadPlayer() {
      if (!session?.user) { setSaveReady(false); return; }
      setAuthLoading(true);
      const user = session.user;
      let { data: playerProfile, error: profileError } = await supabase
        .from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (profileError) console.error('Profile load failed:', profileError.message);
      if (!playerProfile) {
        const suggested = (user.user_metadata?.username || user.email?.split('@')[0] || 'Player')
          .replace(/[^A-Za-z0-9_]/g, '').slice(0, 24) || 'Player';
        const { data: created, error: createError } = await supabase.from('profiles')
          .insert({ id: user.id, username: suggested, family_name: user.user_metadata?.family_name || 'New Family' })
          .select().single();
        if (createError) console.error('Profile creation failed:', createError.message);
        playerProfile = created;
      }
      let { data: saved, error: saveError } = await supabase
        .from('game_saves').select('save_data').eq('user_id', user.id).maybeSingle();
      if (saveError) console.error('Save load failed:', saveError.message);
      const {data:economySnapshot,error:economySnapshotError}=await supabase.rpc('get_player_economy_snapshot');
      if(economySnapshotError) console.warn('Economy snapshot:',economySnapshotError.message);
      const loadedEconomyMode=economySnapshot?.mode==='wallet'?'wallet':'legacy';
      let economyBalance=Number(economySnapshot?.wallet_balance);
      let loadedCrimeState=null, loadedRegularJob=null;
      if(loadedEconomyMode==='wallet'){
        const [{data:crimeState,error:crimeStateError},{data:regularJob,error:regularJobError}]=await Promise.all([
          supabase.rpc('get_player_crime_state_wallet_v1'),
          supabase.rpc('get_active_regular_job_wallet_v1')
        ]);
        if(crimeStateError)console.warn('Crime state:',crimeStateError.message); else loadedCrimeState=crimeState;
        if(regularJobError)console.warn('Regular job state:',regularJobError.message); else loadedRegularJob=regularJob;
      }
      setEconomyMode(loadedEconomyMode);
      // Rent is claimed through the active economy ledger; never use the legacy cash RPC in wallet mode.
      const rentCall=loadedEconomyMode==='wallet'
        ? await supabase.rpc('claim_residential_rent_wallet_v1',{p_request_id:crypto.randomUUID()})
        : await supabase.rpc('claim_residential_rent');
      const rentResult=rentCall.data;
      const rentError=rentCall.error;
      if(rentError) console.warn('Residential rent claim:',rentError.message);
      if(Number(rentResult?.rent)>0){
        if(loadedEconomyMode==='wallet' && Number.isFinite(Number(rentResult.balance))) economyBalance=Number(rentResult.balance);
        const refreshed=await supabase.from('game_saves').select('save_data').eq('user_id',user.id).maybeSingle();
        if(!refreshed.error) saved=refreshed.data;
      }
      if (cancelled) return;
      const savedLanguage=supportedLanguages.some(item=>item.code===user.user_metadata?.language)?user.user_metadata.language:'en';setLanguage(savedLanguage);setLanguageDraft(savedLanguage);
      setProfile(playerProfile ?? { username: user.email?.split('@')[0] || 'PLAYER', family_name: 'New Family', created_at:user.created_at });
      setUsernameDraft(playerProfile?.username || user.email?.split('@')[0] || 'Player');
      if (saved?.save_data) {
        const data = saved.save_data;
        if (loadedEconomyMode==='wallet') setCash(Number.isFinite(economyBalance)?economyBalance:0);
        else if (Number.isFinite(data.cash)) setCash(data.cash);
        if (loadedEconomyMode==='wallet') setRespect(Number(economySnapshot?.respect)||0);
        else if (Number.isFinite(data.respect)) setRespect(data.respect);
        if (Array.isArray(data.buildings)) setBuildings(data.buildings);
        if (Array.isArray(data.landPlots)) setLandPlots(data.landPlots);
        if (Array.isArray(data.territories)) setTerritories(data.territories);
        if (data.territoryOperation && Number.isFinite(data.territoryOperation.endsAt)) setTerritoryOperation(data.territoryOperation);
        if (data.pendingRaid && Number.isFinite(data.pendingRaid.deadline)) setPendingRaid(data.pendingRaid);
        if (data.activeFamilyBattle && Number.isFinite(data.activeFamilyBattle.endsAt)) setActiveFamilyBattle(data.activeFamilyBattle);
        if (Array.isArray(data.selectedBattleMembers)) setSelectedBattleMembers(data.selectedBattleMembers);
        if (Array.isArray(data.battleHistory)) setBattleHistory(data.battleHistory);
        if (typeof data.tab === 'string') setTab(data.tab);
        if (data.activeJob && Number.isFinite(data.activeJob.endsAt)) setActiveJob(data.activeJob);
        if (data.career) { setCareer(data.career); setCareerPreview(data.career.id); }
        if (data.secondaryCareer) setSecondaryCareer(data.secondaryCareer);
        if (loadedEconomyMode==='wallet' && loadedCrimeState){
          setCrimeCooldowns(loadedCrimeState.cooldowns||{});
          setCrimeArrests(Number(loadedCrimeState.arrests)||0);
          const op=loadedCrimeState.active_operation;
          if(op)setActiveJob({id:'crime-'+op.crime_type,title:op.title,crimeType:op.crime_type,alertId:op.alert_id,scene:op.scene,startedAt:Date.parse(op.started_at),endsAt:Date.parse(op.ends_at)});
          else if(loadedRegularJob)setActiveJob({id:'job-'+loadedRegularJob.id,regularJobId:loadedRegularJob.id,title:loadedRegularJob.title,scene:loadedRegularJob.scene,startedAt:Date.parse(loadedRegularJob.started_at),endsAt:Date.parse(loadedRegularJob.ends_at),cashReward:Number(loadedRegularJob.cash_reward)||0,respectReward:Number(loadedRegularJob.respect_reward)||0});
          else setActiveJob(null);
        }else{
          if (data.crimeCooldowns) setCrimeCooldowns(data.crimeCooldowns);
          if (Number.isFinite(data.crimeArrests)) setCrimeArrests(data.crimeArrests);
        }
        if (Number.isFinite(data.jailUntil)) setJailUntil(data.jailUntil);
        setCriminalRecord(Boolean(data.criminalRecord || data.career?.id==='criminal'));
        if (Number.isFinite(data.careerPayAt)) {
          const payOption=careerOptions.find(x=>x.id===data.career?.id);
          const payStart=Math.max(data.careerPayAt,Number(data.jailUntil)||0);
          const offlineHours=Math.min(24,Math.floor(Math.max(0,Date.now()-payStart)/3600000));
          if(loadedEconomyMode==='wallet'){
            // The server payroll RPC owns offline accrual in wallet mode; never credit locally.
            setCareerPayAt(data.careerPayAt);
          }else if(payOption?.salary&&offlineHours>0){
            setCash(v=>v+offlineHours*payOption.salary);
            setCareerPayAt(payStart+offlineHours*3600000);
          }else setCareerPayAt(data.careerPayAt);
        }
        if (Array.isArray(data.familyMembers)) setFamilyMembers(data.familyMembers);
        if (Number.isFinite(data.incomeCollectedAt)) setIncomeCollectedAt(data.incomeCollectedAt);
      }
      if(!saved?.save_data?.career)setTab('jobs');
      setSaveReady(true);
      setAuthLoading(false);
    }
    loadPlayer();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  async function loadResidentialUnits(buildingId) {
    setResidentialBusy(true);
    const {data:units,error}=await supabase.from('residential_units').select('*').eq('building_id',buildingId).order('unit_number');
    if(error){setNotice('Could not load apartment units: '+error.message);setResidentialBusy(false);return;}
    const ownerIds=[...new Set((units||[]).map(u=>u.owner_id).filter(Boolean))];
    let profilesById={};
    if(ownerIds.length){
      const {data:owners}=await supabase.from('profiles').select('id,username').in('id',ownerIds);
      profilesById=Object.fromEntries((owners||[]).map(p=>[p.id,p.username]));
    }
    setResidentialUnits((units||[]).map(u=>({...u,owner_username:u.owner_id?(profilesById[u.owner_id]||'PLAYER'):null})));
    setResidentialBusy(false);
  }

  async function openResidentialBuilding(building) {
    setSelectedCityStructure(null); setSelected(null); setSelectedPlot(null);
    setSelectedResidentialBuilding(building);
    setSelected(null); setSelectedPlot(null);
    setShowResidentialOwners(true);
    setPropertyDetailsOpen(true);
    await loadResidentialUnits(building.id);
    setPropertyDetailsOpen(true);
  }

  async function purchaseResidentialUnit(unit) {
    if(!session?.user?.id || unit.owner_id || residentialBusy) return;
    if(economyMode!=='wallet' && cash < Number(unit.price)){setNotice('Not enough cash to buy this apartment.');return;}
    setResidentialBusy(true);
    const {data,error}=economyMode==='wallet'
      ? await supabase.rpc('purchase_residential_unit_wallet_v1',{p_unit_id:unit.id,p_request_id:crypto.randomUUID()})
      : await supabase.rpc('purchase_residential_unit',{p_unit_id:unit.id});
    if(error){
      const message=error.message.includes('UNIT_ALREADY_SOLD')?'This unit has just been purchased by another player.':
        error.message.includes('NOT_ENOUGH_CASH')?'Not enough cash to buy this apartment.':error.message;
      setNotice(message); setResidentialBusy(false); await loadResidentialUnits(unit.building_id); return;
    }
    if(economyMode==='wallet' && Number.isFinite(Number(data?.balance))) setCash(Number(data.balance));
    else if(economyMode!=='wallet') setCash(v=>Math.max(0,v-Number(data?.price??unit.price)));
    setNotice('Unit #'+unit.unit_number+' is now registered in your name.');
    await loadResidentialUnits(unit.building_id);
  }

  async function sellResidentialUnit(unit) {
    if(!session?.user?.id || unit.owner_id!==session.user.id || residentialBusy || economyMode!=='wallet')return;
    setResidentialBusy(true);
    const {data,error}=await supabase.rpc('release_residential_unit_v1',{p_unit_id:unit.id,p_request_id:crypto.randomUUID()});
    setResidentialBusy(false);
    if(error){setNotice(error.message.includes('ACTIVE_AGENCY_MANDATE_EXISTS')?'Revoke the active agency mandate before immediate release.':error.message);await loadResidentialUnits(unit.building_id);return;}
    const salePrice=Number(data?.refund||0);
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Property released to the city for 50% value: $'+salePrice.toLocaleString('en-US'));
    await loadResidentialUnits(unit.building_id);
  }

  async function convertResidentialUnitToOffice(unit) {
    if(!session?.user?.id || unit.owner_id!==session.user.id || residentialBusy || economyMode!=='wallet') return;
    setResidentialBusy(true);
    const {data,error}=await supabase.rpc('convert_residential_unit_to_commercial_v1',{
      p_unit_id:unit.id,p_request_id:crypto.randomUUID()
    });
    setResidentialBusy(false);
    if(error){
      const msg=error.message||'';
      setNotice(msg.includes('CONVERSION_FEE_NOT_CONFIGURED')
        ? 'The city has not configured the commercial conversion fee yet.'
        : msg.includes('COMMERCIAL_OFFICE_LIMIT_REACHED')
          ? 'You can operate only one active commercial office.'
          : msg.includes('INSUFFICIENT_FUNDS')
            ? 'Not enough cash for the municipal conversion fee.'
            : msg);
      return;
    }
    if(Number.isFinite(Number(data?.balance))) setCash(Number(data.balance));
    setNotice('Property converted to a commercial office. The municipal fee was transferred to the city treasury.');
    await loadResidentialUnits(unit.building_id);
  }

  useEffect(() => {
    if(!session?.user?.id){setResidentialBuildings([]);return;}
    let alive=true;
    const load=async()=>{
      const {data,error}=await supabase.from('residential_buildings').select('*').order('base_unit_price');
      if(!alive)return;
      if(error){console.error('Residential buildings load failed:',error.message);return;}
      setResidentialBuildings(data||[]);
    };
    load();
    const channel=supabase.channel('mf-residential-unit-updates')
      .on('postgres_changes',{event:'*',schema:'public',table:'residential_units'},payload=>{
        if(selectedResidentialBuilding?.id) loadResidentialUnits(selectedResidentialBuilding.id);
      }).subscribe();
    return ()=>{alive=false;supabase.removeChannel(channel);};
  },[session?.user?.id,selectedResidentialBuilding?.id]);

  useEffect(() => {
    if (!session?.user?.id) { setIsCityAdmin(false); setCityStructures([]); return; }
    let alive = true;
    const loadCityControl = async () => {
      const [{data:adminFlag,error:adminError},{data:rows,error:rowsError},{data:inflation,error:inflationError},{data:history,error:historyError}] = await Promise.all([
        supabase.rpc('is_city_admin'),
        supabase.from('city_buildings').select('*').order('y').order('x'),
        supabase.from('city_inflation_settings').select('mode,monthly_rate,automatic_engine_enabled,next_calculation_at,updated_at,automatic_config,wallet_ledger_authoritative').eq('singleton',true).maybeSingle(),
        supabase.from('city_inflation_periods').select('period_start,mode,monthly_rate,status').eq('status','applied').order('period_start',{ascending:false}).limit(12)
      ]);
      if (!alive) return;
      if (adminError) console.error('City admin check failed:',adminError.message);
      if (rowsError) console.error('Shared city structures failed:',rowsError.message);
      setIsCityAdmin(Boolean(adminFlag));
      setCityStructures((rows||[]).filter(b=>publicCityBuildingTypes.includes(b.building_type)));
      if(inflationError) console.error('Inflation settings failed:',inflationError.message);
      if(historyError) console.error('Inflation history failed:',historyError.message);
      if(inflation) {
        setInflationSettings(inflation);
        if(inflation.automatic_config) setInflationConfigDraft(Object.fromEntries(Object.entries(inflation.automatic_config).map(([key,value])=>[key,String(value)])));
      }
      if(history) setInflationHistory([...history].reverse());
    };
    loadCityControl();
    const channel=supabase.channel('mf-shared-city-buildings')
      .on('postgres_changes',{event:'*',schema:'public',table:'city_buildings'},loadCityControl)
      .subscribe();
    return ()=>{alive=false;supabase.removeChannel(channel);};
  },[session?.user?.id]);


  async function loadSocialData() {
    const uid=session?.user?.id;
    if(!uid)return;
    const {data:links,error}=await supabase.from('player_friendships').select('*').or(`requester_id.eq.${uid},addressee_id.eq.${uid}`).order('created_at',{ascending:false});
    if(error){setProfileMessage(error.message);return;}
    const rows=links||[];
    const ids=[...new Set(rows.flatMap(x=>[x.requester_id,x.addressee_id]).filter(x=>x!==uid))];
    const {data:people}=ids.length?await supabase.from('profiles').select('id,username').in('id',ids):{data:[]};
    const nameById=Object.fromEntries((people||[]).map(x=>[x.id,x.username]));
    setFriends(rows.filter(x=>x.status==='accepted').map(x=>({id:x.id,userId:x.requester_id===uid?x.addressee_id:x.requester_id,username:nameById[x.requester_id===uid?x.addressee_id:x.requester_id]||'PLAYER'})));
    setFriendRequests(rows.filter(x=>x.status==='pending'&&x.addressee_id===uid).map(x=>({...x,username:nameById[x.requester_id]||'PLAYER'})));
    setSentFriendRequests(rows.filter(x=>x.status==='pending'&&x.requester_id===uid).map(x=>({...x,username:nameById[x.addressee_id]||'PLAYER'})));
    const {data:familyReqs}=await supabase.from('family_join_requests').select('id,family_id,requester_id,status,created_at').eq('status','pending').order('created_at',{ascending:false});
    const familyIds=[...new Set((familyReqs||[]).map(x=>x.family_id))];
    const requesterIds=[...new Set((familyReqs||[]).map(x=>x.requester_id))];
    const [{data:families},{data:requesters}]=await Promise.all([
      familyIds.length?supabase.from('families').select('id,name').in('id',familyIds):Promise.resolve({data:[]}),
      requesterIds.length?supabase.from('profiles').select('id,username').in('id',requesterIds):Promise.resolve({data:[]})
    ]);
    setFamilyJoinRequests((familyReqs||[]).map(x=>({...x,familyName:families?.find(f=>f.id===x.family_id)?.name||'FAMILY',requesterName:requesters?.find(p=>p.id===x.requester_id)?.username||'PLAYER'})));
  }

  async function searchPlayers() {
    const q=friendSearch.trim();
    if(q.length<3){setFriendResults([]);return;}
    const {data,error}=await supabase.from('profiles').select('id,username').ilike('username',`%${q}%`).neq('id',session.user.id).limit(10);
    if(error){setProfileMessage(error.message);return;}
    const {data:existing}=await supabase.from('player_friendships').select('requester_id,addressee_id,status').or(`requester_id.eq.${session.user.id},addressee_id.eq.${session.user.id}`);
    setFriendResults((data||[]).map(p=>({...p,relation:(existing||[]).find(x=>x.requester_id===p.id||x.addressee_id===p.id)})));
  }

  async function sendFriendRequest(playerId) {
    const {error}=await supabase.from('player_friendships').insert({requester_id:session.user.id,addressee_id:playerId});
    setProfileMessage(error?(error.code==='23505'?'A request already exists.':error.message):'Friend request sent.');
    if(!error){setFriendResults([]);setFriendSearch('');await loadSocialData();}
  }
  async function answerFriendRequest(id,status) {
    const {error}=await supabase.from('player_friendships').update({status,updated_at:new Date().toISOString()}).eq('id',id);
    setProfileMessage(error?.message|| (status==='accepted'?'Friend request accepted.':'Request declined.'));
    if(!error)await loadSocialData();
  }
  async function answerFamilyRequest(id,accept) {
    const result=accept?await supabase.rpc('accept_family_join_request',{p_request_id:id}):await supabase.from('family_join_requests').update({status:'rejected',updated_at:new Date().toISOString()}).eq('id',id);
    setProfileMessage(result.error?.message||(accept?'Player joined your family.':'Family request declined.'));
    if(!result.error){await refreshFamilyNetwork();await loadSocialData();}
  }
  async function requestFamilyJoin(familyId) {
    const {error}=await supabase.from('family_join_requests').insert({family_id:familyId,requester_id:session.user.id});
    setProfileMessage(error?(error.code==='23505'?'You already requested this family.':error.message):'Family join request sent.');
    if(!error)await loadSocialData();
  }
  async function saveLanguage(action) {
    if(action!=='APPLY'){setLanguageDraft(action);return;}
    const nextLanguage=languageDraft;
    if(!supportedLanguages.some(item=>item.code===nextLanguage)||!session?.user)return;
    setLanguageBusy(true);setProfileMessage('');
    const {data,error}=await supabase.auth.updateUser({data:{language:nextLanguage}});
    setLanguageBusy(false);
    if(error){setProfileMessage(error.message);return;}
    setLanguage(nextLanguage);
    if(data?.user)setSession(current=>current?{...current,user:data.user}:current);
    setProfileMessage('Language preference saved successfully.');
  }
  async function saveUsername() {
    const username=usernameDraft.trim();
    if(!/^[A-Za-z0-9_]{3,24}$/.test(username)){setProfileMessage('Username must be 3–24 characters: letters, numbers or underscore.');return;}
    setProfileBusy(true);
    const {data,error}=await supabase.from('profiles').update({username,updated_at:new Date().toISOString()}).eq('id',session.user.id).select().single();
    setProfileBusy(false);
    if(error){setProfileMessage(error.code==='23505'?'That username is already taken.':error.message);return;}
    setProfile(data);setProfileMessage('Username updated successfully.');
  }
  async function loadChatMessages() {
    if(!session?.user?.id)return;
    let query=supabase.from('player_chat_messages').select('id,sender_id,channel,family_id,body,created_at').eq('channel',chatTab).order('created_at',{ascending:false}).limit(80);
    if(chatTab==='global')query=query.is('family_id',null);
    else if(networkFamily?.id)query=query.eq('family_id',networkFamily.id);
    else {setChatMessages([]);return;}
    const {data,error}=await query;
    if(error){setNotice('Chat unavailable: '+error.message);return;}
    const rows=data||[];
    const ids=[...new Set(rows.map(x=>x.sender_id))];
    const {data:senders}=ids.length?await supabase.from('profiles').select('id,username').in('id',ids):{data:[]};
    const names=Object.fromEntries((senders||[]).map(x=>[x.id,x.username]));
    setChatMessages(rows.reverse().map(x=>({...x,username:names[x.sender_id]||'PLAYER'})));
  }
  async function sendChatMessage(e) {
    e.preventDefault();
    const body=chatDraft.trim();
    if(!body||chatBusy||!session?.user?.id)return;
    if(chatTab==='family'&&!networkFamily?.id){setNotice('Join a family to use Family Chat.');return;}
    setChatBusy(true);
    const payload={sender_id:session.user.id,channel:chatTab,family_id:chatTab==='family'?networkFamily.id:null,body};
    const {error}=await supabase.from('player_chat_messages').insert(payload);
    setChatBusy(false);
    if(error){setNotice('Message not sent: '+error.message);return;}
    setChatDraft('');
    await loadChatMessages();
  }

  useEffect(()=>{if(session?.user?.id){supabase.from('residential_units').select('price').eq('owner_id',session.user.id).then(({data,error})=>{if(!error)setOwnedPropertyValue((data||[]).reduce((sum,u)=>sum+Number(u.price||0),0));});}},[session?.user?.id]);
  useEffect(()=>{if(profileOpen)loadSocialData();},[profileOpen,session?.user?.id]);
  useEffect(()=>{
    if(!chatOpen||!session?.user?.id)return;
    loadChatMessages();
    const channel=supabase.channel('mf-chat-'+chatTab+'-'+(chatTab==='family'?(networkFamily?.id||'none'):'global'))
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'player_chat_messages'},()=>loadChatMessages())
      .subscribe();
    return()=>{supabase.removeChannel(channel);};
  },[chatOpen,chatTab,networkFamily?.id,session?.user?.id]);

  function visitCityBuilding(building) {
    const marketId={bank:'bank',jewelry:'jewelry',car_factory:'car-dealer',fashion_brand:'fashion'}[building.building_type];
    setInsideBuilding({
      id:building.id,name:building.display_name,type:'Business',cityType:building.building_type,
      marketId,level:1,shared:true
    });
  }
  function openCityEditor(lot) {
    if (!isCityAdmin) return;
    const record=lot.record || cityStructures.find(b=>Math.abs(Number(b.x)-Number((lot.x/2600*100).toFixed(3)))<.01&&Math.abs(Number(b.y)-Number((lot.y/3200*100).toFixed(3)))<.01);
    setCityEditor({x:lot.x,y:lot.y,record:record||null});
    setCityEditorType(cityBuildingTypes.some(([type])=>type===record?.building_type)?record.building_type:'police');
    setCityEditorName(record?.display_name||'Public Facility');
  }
  async function saveCityBuilding() {
    if (!isCityAdmin || !cityEditor || !session?.user?.id) return;
    const px=Number((cityEditor.x/2600*100).toFixed(3));
    const py=Number((cityEditor.y/3200*100).toFixed(3));
    const display_name=cityEditorName.trim();
    if(display_name.length<2){setNotice('Building name must contain at least 2 characters.');return;}
    if(!cityBuildingTypes.some(([type])=>type===cityEditorType)){setNotice('Only public city facilities can be assigned by the administrator.');return;}
    setCityEditorBusy(true);
    const payload={x:px,y:py,building_type:cityEditorType,display_name,updated_by:session.user.id,updated_at:new Date().toISOString()};
    const result=cityEditor.record
      ? await supabase.from('city_buildings').update(payload).eq('id',cityEditor.record.id)
      : await supabase.from('city_buildings').insert(payload);
    setCityEditorBusy(false);
    if(result.error){setNotice('Could not publish building: '+result.error.message);return;}
    setCityEditor(null);
    const {data,error}=await supabase.from('city_buildings').select('*').order('y').order('x');
    if(!error)setCityStructures((data||[]).filter(b=>publicCityBuildingTypes.includes(b.building_type)));
    setNotice('City building published to every player.');
  }
  async function removeCityBuilding() {
    if(!isCityAdmin||!cityEditor?.record)return;
    setCityEditorBusy(true);
    const {error}=await supabase.from('city_buildings').delete().eq('id',cityEditor.record.id);
    setCityEditorBusy(false);
    if(error){setNotice('Could not remove building: '+error.message);return;}
    setCityEditor(null);
    const {data}=await supabase.from('city_buildings').select('*').order('y').order('x');
    setCityStructures((data||[]).filter(b=>publicCityBuildingTypes.includes(b.building_type)));
  }

  useEffect(() => {
    if(!session?.user?.id||career?.id!=='police')return;
    supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12).then(({data,error})=>{if(!error)setPoliceAlerts(data||[]);});
    const channel=supabase.channel('mf-police-dispatch')
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'job_tasks',filter:'task_type=eq.theft'},payload=>{const task=payload.new;if(task.status==='open')setPoliceAlerts(v=>[task,...v.filter(x=>x.id!==task.id)].slice(0,12));})
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'job_tasks'},payload=>{const task=payload.new;if(task.status!=='open')setPoliceAlerts(v=>v.filter(x=>x.id!==task.id));}).subscribe();
    return ()=>{supabase.removeChannel(channel);};
  },[session?.user?.id,career?.id]);

  useEffect(() => { if(session?.user?.id) refreshFamilyNetwork(); }, [session?.user?.id]);
  useEffect(() => { if(tab==='family'&&session?.user?.id) refreshFamilyNetwork(); }, [tab]);

  useEffect(() => {
    if (!session?.user?.id) return;
    const channel = supabase
      .channel('mf-family-live-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'family_battles' }, () => {
        refreshFamilyNetwork();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'family_memberships' }, () => {
        refreshFamilyNetwork();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session?.user?.id]);


  useEffect(() => {
    if (!session?.user?.id || !saveReady) return;
    const timer = setTimeout(async () => {
      const save_data = { cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, career, secondaryCareer, careerPayAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord };
      if (economyMode==='wallet') {
        const { cash: ignoredCash, ...nonEconomicSaveData } = save_data;
        const { error } = await supabase.rpc('save_player_non_economic_state',{p_save_data:nonEconomicSaveData});
        if (error) console.error('Safe game save failed:', error.message);
      } else {
        const { error } = await supabase.from('game_saves').upsert({
          user_id: session.user.id, save_data, updated_at: new Date().toISOString()
        });
        if (error) console.error('Game save failed:', error.message);
      }
    }, 700);
    return () => clearTimeout(timer);
  }, [session?.user?.id, saveReady, economyMode, cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, career, secondaryCareer, careerPayAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord]);

  useEffect(() => {
    if (!activeJob && !territoryOperation && !pendingRaid && !activeFamilyBattle && !territories.some(t=>t.controlled) && jailUntil<=Date.now()) return;
    const timer = setInterval(() => setJobNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [activeJob, territoryOperation, pendingRaid, activeFamilyBattle, territories, jailUntil]);

  const incomeRateFor = building => {
    const rates = { Business: 120, Operations: 80, Security: 45, Storage: 65, HQ: 0 };
    return (building.marketRate ?? rates[building.type] ?? 50) * (building.level || 1);
  };
  const territoryIncomePerHour = territories.filter(t=>t.controlled).reduce((sum,t)=>sum+t.income,0);
  const familyPower = respect + buildings.reduce((sum,b)=>sum+(b.level||1)*12,0) + familyMembers.reduce((sum,m)=>sum+(m.level||1)*10,0);
  const incomePerHour = buildings.reduce((total, building) => total + incomeRateFor(building), 0) + territoryIncomePerHour;
  useEffect(() => {
    if (!saveReady) return;
    if(economyMode==='wallet'){
      let cancelled=false;
      const syncTerritories=async()=>{
        const {data,error}=await supabase.rpc('refresh_territory_state_wallet_v1');
        if(cancelled)return;
        if(error){console.warn('Territory state sync:',error.message);return;}
        if(Array.isArray(data?.territories))setTerritories(current=>JSON.stringify(current)===JSON.stringify(data.territories)?current:data.territories);
        if(data && 'pendingRaid' in data){
          const nextRaid=data.pendingRaid&&data.pendingRaid!=='null'?data.pendingRaid:null;
          setPendingRaid(current=>JSON.stringify(current)===JSON.stringify(nextRaid)?current:nextRaid);
        }
      };
      syncTerritories();
      const timer=setInterval(syncTerritories,10000);
      return ()=>{cancelled=true;clearInterval(timer);};
    }
    const timer = setInterval(() => {
      const now = Date.now();
      if (pendingRaid) {
        if (now >= pendingRaid.deadline) {
          const lost = territories.find(t=>t.id===pendingRaid.territoryId);
          setTerritories(list=>list.map(t=>t.id===pendingRaid.territoryId?{...t,controlled:false,nextRaidAt:null}:t));
          setPendingRaid(null);
          if (lost) setNotice('The '+lost.rival+' pushed your crew out of '+lost.name+'. You lost control and its hourly income.');
        }
        return;
      }
      const due = territories.find(t=>t.controlled && Number.isFinite(t.nextRaidAt) && t.nextRaidAt<=now);
      if (due) {
        const enemyPower = due.defense + 20 + Math.max(0,(due.defenseLevel||1)-1)*15;
        setPendingRaid({territoryId:due.id,startedAt:now,deadline:now+90000,enemyPower});
        setNotice('WARNING! '+due.rival+' is attacking '+due.name+'. Defend it within 90 seconds!');
      }
    },1000);
    return () => clearInterval(timer);
  }, [saveReady, economyMode, session?.user?.id]);

  useEffect(() => {
    if (!saveReady || economyMode==='wallet') return;
    const legacy = territories.some(t=>t.controlled && !Number.isFinite(t.nextRaidAt));
    if (legacy) setTerritories(list=>list.map(t=>t.controlled && !Number.isFinite(t.nextRaidAt)?{...t,nextRaidAt:Date.now()+180000}:t));
  }, [saveReady, territories]);


  useEffect(() => {
    if (!session?.user?.id || !saveReady || incomePerHour <= 0) return;
    if (economyMode === 'wallet') {
      let cancelled = false;
      const collectServerIncome = async () => {
        const {data,error}=await supabase.rpc('claim_passive_income_wallet_v1',{p_request_id:crypto.randomUUID()});
        if(cancelled)return;
        if(error){console.warn('Server passive income claim:',error.message);return;}
        if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
        if(Number(data?.amount)>0){
          setNotice("Your businesses and territories generated $"+Number(data.amount).toLocaleString("en-US")+" while you were away.");
        }
      };
      collectServerIncome();
      const timer=setInterval(collectServerIncome,60*60*1000);
      return ()=>{cancelled=true;clearInterval(timer);};
    }
    const collectIncome = () => {
      const now = Date.now();
      const elapsed = Math.min(Math.max(0, now - incomeCollectedAt), 8 * 60 * 60 * 1000);
      const earned = Math.floor(elapsed * incomePerHour / 3600000);
      if (earned > 0) {
        setCash(value => value + earned);
        setIncomeCollectedAt(now);
        setNotice("Your businesses generated $" + earned.toLocaleString("en-US") + " while you were away.");
      }
    };
    collectIncome();
    const timer = setInterval(collectIncome, 10000);
    return () => clearInterval(timer);
  }, [session?.user?.id, saveReady, economyMode, incomePerHour, incomeCollectedAt]);

  useEffect(()=>{
    const option=careerOptions.find(x=>x.id===career?.id);
    if(!saveReady||!option?.salary)return;
    if(economyMode==='wallet'){
      const claimSalary=async()=>{
        const {data,error}=await supabase.rpc('claim_career_salary_wallet_v1',{p_request_id:crypto.randomUUID()});
        if(error){console.warn('Server payroll claim:',error.message);return;}
        if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
        if(data?.next_pay_at)setCareerPayAt(Date.parse(data.next_pay_at));
        if(Number(data?.amount)>0)setNotice(`PAYDAY · Your ${option.title} salary added ${Number(data.amount).toLocaleString('en-US')}.`);
      };
      claimSalary();
      const timer=setInterval(claimSalary,60000);
      return ()=>clearInterval(timer);
    }
    if(Date.now()<jailUntil)return;
    const timer=setInterval(()=>{
      const now=Date.now();const hours=Math.floor(Math.max(0,now-careerPayAt)/3600000);
      if(hours>0){const earned=hours*option.salary;setCash(v=>v+earned);setCareerPayAt(v=>v+hours*3600000);setNotice(`PAYDAY · Your ${option.title} salary added ${earned.toLocaleString('en-US')}.`);}
    },60000);
    return ()=>clearInterval(timer);
  },[saveReady,economyMode,session?.user?.id,career?.id,careerPayAt,jailUntil]);

  const active = buildings.find(b => b.id === selected);
  const interiorProfile = insideBuilding ? getInteriorProfile(insideBuilding) : interiorProfiles.HQ;
  const activeInteriorRoom = interiorProfile.rooms.find(room=>room.id===interiorRoom) || interiorProfile.rooms[0];
  const plot = landPlots.find(p => p.id === selectedPlot);
  const cost = active ? active.level * 2500 : 2500;
  const landCost = 3000;
  const buildingOptions = [{name:'Nightclub',type:'Business',icon:'♫',cost:4500},{name:'Garage',type:'Operations',icon:'⚒',cost:4000},{name:'Safehouse',type:'Security',icon:'◆',cost:3500},{name:'Warehouse',type:'Storage',icon:'▦',cost:5000}];
  const marketOptions = [
    {id:'laundromat',name:'Laundromat',type:'Business',icon:'◉',cost:6500,rate:190,requiredRespect:10,description:'A quiet cash business with steady neighborhood traffic.'},
    {id:'jewelry',name:'Jewelry Workshop',type:'Business',icon:'◇',cost:14000,rate:420,requiredRespect:30,description:'Turn precious metals into a high-value family enterprise.'},
    {id:'car-dealer',name:'Motor Company',type:'Operations',icon:'▰',cost:18000,rate:520,requiredRespect:45,description:'A legitimate showroom with a profitable service network.'},
    {id:'fashion',name:'Tailor House',type:'Business',icon:'✂',cost:26000,rate:760,requiredRespect:65,description:'Build a respected clothing label across the district.'},
    {id:'bank',name:'Private Bank',type:'Business',icon:'＄',cost:65000,rate:1800,requiredRespect:100,description:'The first pillar of a true financial empire.'}
  ];
  const freeOwnedPlot = landPlots.find(p=>p.owned && !p.built);
  async function walletPropertyMutation(action,plotId=null,buildingId=null,assetCode=null) {
    const {data,error}=await supabase.rpc('mutate_property_wallet_v1',{
      p_action:action,p_plot_id:plotId,p_building_id:buildingId,p_asset_code:assetCode,p_request_id:crypto.randomUUID()
    });
    if(error){setNotice('Property transaction failed: '+error.message);return null;}
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Array.isArray(data?.buildings))setBuildings(data.buildings);
    if(Array.isArray(data?.landPlots))setLandPlots(data.landPlots);
    return data;
  }
  async function buyLand() {
    if (!plot) { setNotice('Select a land plot first.'); return; }
    if(economyMode==='wallet'){
      const result=await walletPropertyMutation('buy_land',plot.id);
      if(result)setNotice('Land acquired. Choose a property to build.');
      return;
    }
    if (cash < landCost) { setNotice('Not enough cash to buy this land.'); return; }
    setCash(v => v - landCost);
    setLandPlots(list => list.map(p => p.id === plot.id ? {...p, owned:true} : p));
    setNotice('Land acquired. Choose a property to build.');
  }
  async function construct(option) {
    if (!plot?.owned) { setNotice('Buy this land before constructing.'); return; }
    if(economyMode==='wallet'){
      const code=({Nightclub:'nightclub',Garage:'garage',Safehouse:'safehouse',Warehouse:'warehouse'})[option.name];
      const result=await walletPropertyMutation('construct',plot.id,null,code);
      if(result){const created=result.buildings?.[result.buildings.length-1];if(created)setSelected(created.id);setSelectedPlot(null);setNotice(`${option.name} is now under your control.`);}
      return;
    }
    if (cash < option.cost) { setNotice('Not enough cash to construct this property.'); return; }
    const id = Math.max(0,...buildings.map(b=>b.id))+1;
    setCash(v => v - option.cost);
    setBuildings(list => [...list,{id,name:option.name,type:option.type,level:1,x:plot.x,y:plot.y,icon:option.icon,purchasePrice:option.cost}]);
    setLandPlots(list => list.map(p => p.id === plot.id ? {...p,built:true} : p));
    setSelected(id); setSelectedPlot(null);
    setNotice(`${option.name} is now under your control.`);
  }
  async function buyMarketBusiness(option) {
    if(economyMode==='wallet'){
      const targetPlot=freeOwnedPlot;
      if(!targetPlot){setNotice('Buy and secure an empty plot on the city map first.');return;}
      const result=await walletPropertyMutation('buy_market_business',targetPlot.id,null,option.id);
      if(result){
        const created=result.buildings?.[result.buildings.length-1];
        if(created)setSelected(created.id);
        if(Number.isFinite(Number(result.respect)))setRespect(Number(result.respect));
        setTab('empire');
        setNotice(option.name+' acquired. Your new asset is now part of the family portfolio.');
      }
      return;
    }
    const targetPlot = freeOwnedPlot;
    if (respect < option.requiredRespect) { setNotice('Requires '+option.requiredRespect+' Respect to acquire '+option.name+'.'); return; }
    if (!targetPlot) { setNotice('Buy and secure an empty plot on the city map first.'); return; }
    if (cash < option.cost) { setNotice('Not enough cash to acquire this business.'); return; }
    const id = Math.max(0,...buildings.map(b=>b.id))+1;
    setCash(v=>v-option.cost);
    setBuildings(list=>[...list,{id,name:option.name,type:option.type,level:1,x:targetPlot.x,y:targetPlot.y,icon:option.icon,purchasePrice:option.cost,marketId:option.id,marketRate:option.rate}]);
    setLandPlots(list=>list.map(p=>p.id===targetPlot.id?{...p,built:true}:p));
    setSelected(id); setTab('empire');
    setNotice(option.name+' acquired. Your new asset is now part of the family portfolio.');
  }
  async function sellProperty(buildingId) {
    const target=buildings.find(b=>b.id===buildingId);
    if (!target || target.type==='HQ') return;
    if(economyMode==='wallet'){
      const result=await walletPropertyMutation('sell_property',null,buildingId);
      if(result){if(selected===buildingId)setSelected(buildings.find(b=>b.type==='HQ')?.id ?? null);setNotice(target.name+' sold. The land remains in your control.');}
      return;
    }
    const base=target.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[target.type] || 3000);
    const resale=Math.max(500,Math.round(base*.55+Math.max(0,(target.level||1)-1)*1250));
    setCash(v=>v+resale);
    setBuildings(list=>list.filter(b=>b.id!==buildingId));
    setLandPlots(list=>list.map(p=>p.x===target.x && p.y===target.y?{...p,owned:true,built:false}:p));
    if(selected===buildingId)setSelected(buildings.find(b=>b.type==='HQ')?.id ?? null);
    setNotice(target.name+' sold for $'+resale.toLocaleString('en-US')+'. The land remains in your control.');
  }
  async function challengeTerritory(territoryId) {
    const target=territories.find(t=>t.id===territoryId);
    if(!target || target.controlled || territoryOperation || activeJob || pendingRaid || activeFamilyBattle) return;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_territory_wallet_v1',{p_action:'start',p_territory_id:territoryId,p_request_id:crypto.randomUUID()});
      if(error){setNotice(error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      if(Array.isArray(data?.territories))setTerritories(data.territories);
      setTerritoryOperation(data.territoryOperation&&data.territoryOperation!=='null'?data.territoryOperation:null);
      setPendingRaid(data.pendingRaid&&data.pendingRaid!=='null'?data.pendingRaid:null);
      setJobNow(Date.now());setNotice('Your crew is moving into '+target.name+'. Keep the operation alive until they report back.');return;
    }
    if(respect<target.requiredRespect){setNotice('You need '+target.requiredRespect+' Respect before challenging this district.');return;}
    if(cash<target.cost){setNotice('Not enough cash to fund this territory operation.');return;}
    if(familyMembers.length<1){setNotice('Recruit at least one family specialist before taking territory.');return;}
    if(familyPower<target.defense){setNotice('The rival family is too strong. Build more power and return.');return;}
    const startedAt=Date.now();
    const durationMs=18000+Math.ceil(target.defense/20)*1000;
    setCash(v=>v-target.cost);
    setTerritoryOperation({territoryId,startedAt,endsAt:startedAt+durationMs,powerAtLaunch:familyPower});
    setJobNow(startedAt);
    setNotice('Your crew is moving into '+target.name+'. Keep the operation alive until they report back.');
  }
  async function claimTerritory() {
    if(!territoryOperation || Date.now()<territoryOperation.endsAt) return;
    const target=territories.find(t=>t.id===territoryOperation.territoryId);
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_territory_wallet_v1',{
        p_action:'claim',p_territory_id:null,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
      if(Array.isArray(data?.territories))setTerritories(data.territories);
      setTerritoryOperation(null);
      setNotice('District secured! '+(target?.name||'Territory')+' now belongs to your family. +$'+Number(data?.reward||0).toLocaleString('en-US')+' and +'+Number(data?.respect_reward||0)+' Respect.');
      return;
    }
    if(!target || target.controlled){setTerritoryOperation(null);return;}
    setTerritories(list=>list.map(t=>t.id===target.id?{...t,controlled:true,defenseLevel:t.defenseLevel||1,localDefense:t.localDefense||t.defense,nextRaidAt:Date.now()+180000}:t));
    setCash(v=>v+target.reward);
    setRespect(v=>v+target.respectReward);
    setTerritoryOperation(null);
    setNotice('District secured! '+target.name+' now belongs to your family. +$'+target.reward.toLocaleString('en-US')+' and +'+target.respectReward+' Respect.');
  }
  async function defendTerritory() {
    if(!pendingRaid) return;
    const target=territories.find(t=>t.id===pendingRaid.territoryId);
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_territory_wallet_v1',{p_action:'defend',p_territory_id:null,p_request_id:crypto.randomUUID()});
      if(error){setNotice(error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
      if(Array.isArray(data?.territories))setTerritories(data.territories);
      setPendingRaid(null);
      if(Number(data?.respect_reward)>0)setNotice('Defense successful! '+(target?.name||'Your territory')+' held against '+(target?.rival||'the rival crew')+'. Your crew earned a defense bonus.');
      else setNotice('Defense failed. '+(target?.rival||'The rival crew')+' seized '+(target?.name||'the territory')+'.');
      return;
    }
    if(!target || !target.controlled){setPendingRaid(null);return;}
    const defense=target.localDefense||target.defense||0;
    if(defense>=pendingRaid.enemyPower){
      setTerritories(list=>list.map(t=>t.id===target.id?{...t,nextRaidAt:Date.now()+300000}:t));
      setCash(v=>v+Math.round(target.income*0.5));
      setRespect(v=>v+3);
      setNotice('Defense successful! '+target.name+' held against '+target.rival+'. Your crew earned a defense bonus.');
    } else {
      setTerritories(list=>list.map(t=>t.id===target.id?{...t,controlled:false,nextRaidAt:null}:t));
      setNotice('Defense failed. '+target.rival+' seized '+target.name+'. Reinforce your districts before the next attack.');
    }
    setPendingRaid(null);
  }
  const battleOpponents = [
    {id:'harbor',name:'Harbor Kings',district:'The Old Docks',power:55,requiredRespect:0,cost:500,reward:2200,respectReward:8},
    {id:'redcrown',name:'Red Crown',district:'Central Market',power:105,requiredRespect:25,cost:1800,reward:6200,respectReward:22},
    {id:'blackhand',name:'The Black Hand',district:'Uptown Heights',power:185,requiredRespect:70,cost:4500,reward:14500,respectReward:48}
  ];
  const combatPower = member => ({Enforcer:30,Driver:19,Accountant:13}[member.role]||10)*(member.level||1);
  const selectedPower = familyMembers.filter(m=>selectedBattleMembers.includes(m.id)).reduce((n,m)=>n+combatPower(m),0)+Math.floor(respect*.15);
  function toggleBattleMember(memberId) {
    setSelectedBattleMembers(list=>list.includes(memberId)?list.filter(id=>id!==memberId):list.length>=3?list:[...list,memberId]);
  }
  async function launchFamilyBattle(opponent) {
    if(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)return;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_family_battle_wallet_v1',{p_action:'start',p_opponent_id:opponent.id,p_selected_member_ids:selectedBattleMembers,p_request_id:crypto.randomUUID()});
      if(error){setNotice(error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      setActiveFamilyBattle(data.activeFamilyBattle);
      setJobNow(Date.now());setNotice('Your strike team is moving against '+opponent.name+'. The outcome will be ready in 16 seconds.');return;
    }
    const squad=familyMembers.filter(m=>selectedBattleMembers.includes(m.id));
    if(!squad.length){setNotice('Choose at least one family member for the strike team.');return;}
    if(respect<opponent.requiredRespect){setNotice('Your family needs '+opponent.requiredRespect+' Respect to challenge '+opponent.name+'.');return;}
    if(cash<opponent.cost){setNotice('Not enough cash to prepare this family operation.');return;}
    const power=squad.reduce((n,m)=>n+combatPower(m),0)+Math.floor(respect*.15);
    const startedAt=Date.now();
    const won=power>=opponent.power;
    setCash(v=>v-opponent.cost);
    setActiveFamilyBattle({opponentId:opponent.id,opponentName:opponent.name,startedAt,endsAt:startedAt+16000,teamIds:squad.map(m=>m.id),teamNames:squad.map(m=>m.name),teamPower:power,enemyPower:opponent.power,won,reward:opponent.reward,respectReward:opponent.respectReward});
    setJobNow(startedAt);
    setNotice('Your strike team is moving against '+opponent.name+'. The outcome will be ready in 16 seconds.');
  }
  async function claimFamilyBattle() {
    if(!activeFamilyBattle || Date.now()<activeFamilyBattle.endsAt) return;
    const battle=activeFamilyBattle;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_family_battle_wallet_v1',{
        p_action:'claim',p_opponent_id:null,p_selected_member_ids:null,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
      if(Array.isArray(data?.battleHistory))setBattleHistory(data.battleHistory);
      setActiveFamilyBattle(null);
      if(data?.won){
        setNotice('Victory over '+battle.opponentName+'! The family earned $'+Number(data.reward||0).toLocaleString('en-US')+' and '+Number(data.respect_reward||0)+' Respect.');
      }else{
        setNotice('The strike team was pushed back by '+battle.opponentName+'. Your crew lost 2 Respect.');
      }
      return;
    }
    if(battle.won){
      setCash(v=>v+battle.reward);
      setRespect(v=>v+battle.respectReward);
      setNotice('Victory over '+battle.opponentName+'! The family earned $'+battle.reward.toLocaleString('en-US')+' and '+battle.respectReward+' Respect.');
    } else {
      setRespect(v=>Math.max(0,v-2));
      setNotice('The strike team was pushed back by '+battle.opponentName+'. Your crew escaped, but the family lost 2 Respect.');
    }
    setBattleHistory(list=>[{id:Date.now(),opponent:battle.opponentName,won:battle.won,power:battle.teamPower,enemyPower:battle.enemyPower,at:Date.now()},...list].slice(0,8));
    setActiveFamilyBattle(null);
  }
  async function fortifyTerritory(territoryId) {
    const target=territories.find(t=>t.id===territoryId);
    if(!target || !target.controlled) return;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_territory_wallet_v1',{p_action:'fortify',p_territory_id:territoryId,p_request_id:crypto.randomUUID()});
      if(error){setNotice(error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      if(Array.isArray(data?.territories))setTerritories(data.territories);
      setNotice(target.name+' reinforced. District defense increased by 25 PWR.');return;
    }
    const level=target.defenseLevel||1;
    const cost=level*3000;
    if(cash<cost){setNotice('Not enough cash to reinforce this district.');return;}
    setCash(v=>v-cost);
    setTerritories(list=>list.map(t=>t.id===territoryId?{...t,defenseLevel:level+1,localDefense:(t.localDefense||t.defense||25)+25}:t));
    setNotice(target.name+' reinforced. District defense increased by 25 PWR.');
  }
  async function upgradeProperty(buildingId) {
    const target = buildings.find(b => b.id === buildingId);
    if (!target) return;
    if(economyMode==='wallet'){
      const result=await walletPropertyMutation('upgrade_property',null,buildingId);
      if(result){setRespect(Number(result.respect)||0);setNotice(`${target.name} upgraded. The family grows stronger.`);}
      return;
    }
    const upgradeCost = (target.level || 1) * 2500;
    if (cash < upgradeCost) { setNotice('Not enough cash for this upgrade. Complete a job first.'); return; }
    setCash(v => v - upgradeCost);
    setBuildings(list => list.map(b => b.id === buildingId ? { ...b, level: (b.level || 1) + 1 } : b));
    setNotice(`${target.name} upgraded. The family grows stronger.`);
    setRespect(v => v + 10);
  }
  function upgrade() { upgradeProperty(selected); }
  const recruitmentOptions = [
    { role: 'Driver', title: 'Getaway Driver', cost: 2500, icon: '▰', perk: 'Cuts job time by 10%', description: 'Knows every alley and escape route.' },
    { role: 'Enforcer', title: 'Street Enforcer', cost: 4000, icon: '◆', perk: '+20% respect from jobs', description: 'Makes the family name carry weight.' },
    { role: 'Accountant', title: 'Family Accountant', cost: 5000, icon: '＄', perk: '+15% cash from jobs', description: 'Keeps the books and finds extra profit.' }
  ];
  async function recruitMember(option) {
    if (familyMembers.length >= 5) { setNotice('Your crew is full. Five members maximum for now.'); return; }
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_family_crew_wallet_v1',{p_action:'recruit',p_role:option.role,p_member_id:null,p_request_id:crypto.randomUUID()});
      if(error){setNotice(error.message==='NOT_ENOUGH_CASH'?'Not enough cash to recruit this member.':error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      if(Array.isArray(data?.familyMembers))setFamilyMembers(data.familyMembers);
      setNotice((data?.member?.name||'A specialist')+' joined the family.');return;
    }
    if (cash < option.cost) { setNotice('Not enough cash to recruit this member.'); return; }
    const names = { Driver: ['Louie Fastlane','Mickey Wheels','Joey Shortcut'], Enforcer: ['Big Sal','Rocco Iron','Vinnie Knuckles'], Accountant: ['Eddie Ledger','Frank Numbers','Nicky Books'] };
    const used = familyMembers.filter(m => m.role === option.role).length;
    const name = names[option.role][used % names[option.role].length];
    setCash(v => v - option.cost);
    setFamilyMembers(list => [...list, { id: Date.now(), name, role: option.role, icon: option.icon, level: 1 }]);
    setNotice(`${name} joined the family.`);
  }

  async function trainMember(memberId) {
    const member = familyMembers.find(m => m.id === memberId);
    if (!member) return;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('mutate_family_crew_wallet_v1',{p_action:'train',p_role:null,p_member_id:Number(memberId),p_request_id:crypto.randomUUID()});
      if(error){setNotice(error.message==='NOT_ENOUGH_CASH'?'Not enough cash to train this specialist.':error.message);return;}
      if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
      if(Array.isArray(data?.familyMembers))setFamilyMembers(data.familyMembers);
      setNotice(member.name+' training completed.');return;
    }
    const level = member.level || 1;
    const trainingCost = 1500 * level;
    if (cash < trainingCost) { setNotice('Not enough cash to train this specialist.'); return; }
    setCash(v => v - trainingCost);
    setFamilyMembers(list => list.map(m => m.id === memberId ? { ...m, level: level + 1 } : m));
    setNotice(`${member.name} trained to level ${level + 1}. Their specialty is stronger now.`);
  }

  const availableJobs = [
    { id: 'car-theft', title: 'Steal a Parked Car', description: 'Take a parked car across the district. Your first step into the city’s underworld.', duration: 18000, cashReward: 1200, respectReward: 3, difficulty: 'STARTER', icon: '▰', scene:'car' },
    { id: 'protection-run', title: 'Collect Protection Money', description: "Collect the family's dues from a local business in Little Italy.", duration: 12000, cashReward: 1800, respectReward: 5, difficulty: 'LOW', icon: '◆', scene:'protection' },
    { id: 'night-delivery', title: 'Night Delivery', description: 'Move a discreet package across the district before sunrise.', duration: 25000, cashReward: 3500, respectReward: 10, difficulty: 'MEDIUM', icon: '▣', scene:'delivery' },
    { id: 'rival-surveillance', title: 'Watch the Rivals', description: 'Keep an eye on a rival crew and bring back useful information.', duration: 40000, cashReward: 6000, respectReward: 18, difficulty: 'HIGH', icon: '◉', scene:'surveillance' }
  ];

  function jobLock(job) {
    if (job.id === 'protection-run' && respect < 3) return 'Requires 3 Respect · complete a street job first';
    if (job.id === 'night-delivery' && (respect < 8 || !landPlots.some(p => p.owned || p.built))) return 'Requires 8 Respect and your first owned plot';
    if (job.id === 'rival-surveillance' && (respect < 15 || familyMembers.length < 1)) return 'Requires 15 Respect and at least one crew member';
    return '';
  }

  const storyObjective = (() => {
    const ownsLand = landPlots.some(p => p.owned || p.built);
    if (!ownsLand) return {
      chapter: 'CHAPTER 01 · THE STREETS',
      title: 'Earn $3,000 to buy your first plot',
      detail: 'Make your name on the streets. Buy a piece of Little Italy and turn it into your first hideout.',
      progress: Math.min(100, Math.round(cash / 3000 * 100)),
      status: '$ ' + cash.toLocaleString('en-US') + ' / $ 3,000'
    };
    if (buildings.length < 2) return {
      chapter: 'CHAPTER 02 · A PLACE TO CALL YOUR OWN',
      title: 'Build your first street business',
      detail: 'Your land is secured. Put it to work by constructing a business or operation.',
      progress: 0,
      status: '0 / 1 BUSINESS BUILT'
    };
    if (familyMembers.length === 0) return {
      chapter: 'CHAPTER 03 · THE INNER CIRCLE',
      title: 'Recruit your first specialist',
      detail: 'A growing operation needs trusted people. Bring a driver, enforcer or accountant into the family.',
      progress: 0,
      status: '0 / 1 CREW RECRUITED'
    };
    if (respect < 50) return {
      chapter: 'CHAPTER 04 · A NAME IN THE CITY',
      title: 'Earn 50 Respect',
      detail: 'Your first crew member is in. Complete jobs and make the other families take notice.',
      progress: Math.min(100, Math.round(respect / 50 * 100)),
      status: respect.toLocaleString('en-US') + ' / 50 RESPECT'
    };
    if (buildings.length < 5) return {
      chapter: 'CHAPTER 05 · THE RISING FAMILY',
      title: 'Expand to four family properties',
      detail: 'The streets know your name. Secure more plots, expand your operations and build the infrastructure of a serious organisation.',
      progress: Math.min(100, Math.round((buildings.length - 1) / 4 * 100)),
      status: Math.max(0, buildings.length - 1) + ' / 4 PROPERTIES'
    };
    const empireAssets = ['jewelry','car-dealer','fashion','bank'];
    const ownedEmpireAssets = empireAssets.filter(id => buildings.some(b => b.marketId === id)).length;
    if (ownedEmpireAssets < empireAssets.length) return {
      chapter: 'CHAPTER 06 · THE ECONOMIC EMPIRE',
      title: 'Build your legitimate business empire',
      detail: 'Move beyond the streets. Acquire a Jewelry Workshop, Motor Company, Tailor House and Private Bank. Each business needs an empty owned plot, enough cash and the required Respect.',
      progress: Math.round(ownedEmpireAssets / empireAssets.length * 100),
      status: ownedEmpireAssets + ' / 4 KEY BUSINESSES · JEWELRY · MOTOR · FASHION · BANK'
    };
    return {
      chapter: 'CHAPTER 07 · THE DON OF NEW YORK',
      title: 'Your empire is established',
      detail: 'You own the four pillars of a legitimate empire. Keep expanding your portfolio, defending your districts and building your family’s influence across the city.',
      progress: 100,
      status: '4 / 4 KEY BUSINESSES · EMPIRE ESTABLISHED'
    };
  })();

  async function saveInflationConfig() {
    if(!isCityAdmin || inflationBusy) return;
    const config={};
    for(const [key,label] of inflationConfigFields){
      const raw=inflationConfigDraft[key];
      if(raw===undefined || String(raw).trim()==='' || !Number.isFinite(Number(raw))){
        setInflationMessage('Complete every automatic setting with a valid number: '+label);return;
      }
      config[key]=Number(raw);
    }
    setInflationBusy(true);setInflationMessage('');
    const {error}=await supabase.rpc('admin_configure_city_inflation_engine',{p_config:config});
    if(error){setInflationMessage(error.message||'The server rejected the automatic configuration.');setInflationBusy(false);return;}
    const {data:settings}=await supabase.from('city_inflation_settings').select('mode,monthly_rate,automatic_engine_enabled,next_calculation_at,updated_at,automatic_config,wallet_ledger_authoritative').eq('singleton',true).maybeSingle();
    if(settings)setInflationSettings(settings);
    setInflationMessage('Automatic calculation rules saved. You can now select Automatic mode; the engine will wait for sufficient real economic data.');
    setInflationBusy(false);
  }

  useEffect(()=>{
    if(!session?.user?.id||!isCityAdmin)return;
    let alive=true;
    supabase.from('municipal_economy_settings').select('commercial_conversion_fee').eq('singleton',true).maybeSingle()
      .then(({data})=>{if(alive&&data)setConversionFeeDraft(data.commercial_conversion_fee==null?'':String(data.commercial_conversion_fee));});
    return ()=>{alive=false;};
  },[session?.user?.id,isCityAdmin]);

  useEffect(()=>{
    if(!session?.user?.id||!isCityAdmin)return;
    let alive=true;
    supabase.from('taxi_economy_settings').select('daily_base_per_active_taxi,completed_ride_fare').eq('singleton',true).maybeSingle()
      .then(({data})=>{if(alive&&data){setTaxiDailyBaseDraft(data.daily_base_per_active_taxi==null?'':String(data.daily_base_per_active_taxi));setTaxiRideFareDraft(data.completed_ride_fare==null?'':String(data.completed_ride_fare));}});
    return ()=>{alive=false;};
  },[session?.user?.id,isCityAdmin]);

  async function saveTaxiRates(){
    if(!isCityAdmin||inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()==='')return;
    const base=Number(taxiDailyBaseDraft),fare=Number(taxiRideFareDraft);
    if(!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(fare)||fare<0){setTaxiRateMessage('Enter whole non-negative amounts.');return;}
    setInflationBusy(true);setTaxiRateMessage('');
    const {error}=await supabase.rpc('admin_set_taxi_economy_v1',{p_daily_base:base,p_ride_fare:fare});
    setInflationBusy(false);setTaxiRateMessage(error?error.message:'Taxi economy rates saved.');
  }

  async function saveCommercialConversionFee(){
    if(!isCityAdmin||inflationBusy||conversionFeeDraft.trim()==='')return;
    const fee=Number(conversionFeeDraft);
    if(!Number.isSafeInteger(fee)||fee<0){setConversionFeeMessage('Enter a whole non-negative amount.');return;}
    setInflationBusy(true);setConversionFeeMessage('');
    const {data,error}=await supabase.rpc('admin_set_commercial_conversion_fee',{p_fee:fee});
    if(error){setConversionFeeMessage(error.message||'The server rejected the fee.');setInflationBusy(false);return;}
    setConversionFeeMessage('Municipal conversion fee saved.');
    setInflationBusy(false);
  }

  async function saveInflationMode(mode) {
    if(!isCityAdmin || inflationBusy) return;
    const parsedRate=Number(inflationRateDraft);
    if(mode==='manual' && (inflationRateDraft.trim()==='' || !Number.isFinite(parsedRate) || parsedRate<0)){
      setInflationMessage('Enter a valid non-negative monthly percentage first.');
      return;
    }
    setInflationBusy(true);
    setInflationMessage('');
    const {data,error}=await supabase.rpc('admin_set_city_inflation',{
      p_mode:mode,
      p_monthly_rate:mode==='manual'?parsedRate:null,
      p_note:mode==='manual'?'Manual monthly inflation rate set from root admin panel':'Mode changed from root admin panel'
    });
    if(error){
      setInflationMessage(error.message||'The server rejected the change. The previous mode remains active.');
      setInflationBusy(false);
      return;
    }
    const [{data:settings},{data:history}]=await Promise.all([
      supabase.from('city_inflation_settings').select('mode,monthly_rate,automatic_engine_enabled,next_calculation_at,updated_at,automatic_config,wallet_ledger_authoritative').eq('singleton',true).maybeSingle(),
      supabase.from('city_inflation_periods').select('period_start,mode,monthly_rate,status').eq('status','applied').order('period_start',{ascending:false}).limit(12)
    ]);
    if(settings) setInflationSettings(settings);
    if(history) setInflationHistory([...history].reverse());
    setInflationMessage(data?.success?'Inflation settings saved and confirmed by server.':'Settings saved.');
    setInflationBusy(false);
  }

  async function refreshFamilyNetwork() {
    if (!session?.user?.id) return;
    const uid=session.user.id;
    const {data:orgStatus}=await supabase.rpc('get_criminal_organization_status');
    if(orgStatus)setCriminalOrgStatus(orgStatus);
    const {data:membership,error:me}=await supabase.from('family_memberships').select('family_id,role').eq('user_id',uid).maybeSingle();
    if(me){setFamilyNotice(me.message);return;}
    if(!membership){setNetworkFamily(null);setNetworkMembers([]);}
    else {
      const {data:family,error:fe}=await supabase.from('families').select('*').eq('id',membership.family_id).maybeSingle();
      if(fe){setFamilyNotice(fe.message);return;}
      const {data:members,error:re}=await supabase.from('family_memberships').select('user_id,role,joined_at').eq('family_id',membership.family_id);
      if(re){setFamilyNotice(re.message);return;}
      const ids=(members||[]).map(x=>x.user_id);
      const {data:profiles}=ids.length?await supabase.from('profiles').select('id,username').in('id',ids):{data:[]};
      setNetworkFamily({...family,myRole:membership.role});
      setFamilySpecialtyDraft(family.criminal_specialty||'theft');
      setNetworkMembers((members||[]).map(x=>({...x,username:profiles?.find(p=>p.id===x.user_id)?.username||'PLAYER'})));
    }
    const {data:directory,error:de}=await supabase.from('families').select('id,name,leader_id,created_at').order('created_at',{ascending:false}).limit(30);
    const {data:battles,error:be}=await supabase.from('family_battles').select('*').order('created_at',{ascending:false}).limit(30);
    if(!be)setFamilyBattles(battles||[]);
    if(!de){
      setFamilyDirectory(directory||[]);
      const familyIds=(directory||[]).map(x=>x.id);
      if(familyIds.length){
        const {data:allMemberships}=await supabase.from('family_memberships').select('family_id,user_id,role').in('family_id',familyIds);
        const {data:leaders}=await supabase.from('profiles').select('id,username').in('id',(directory||[]).map(x=>x.leader_id));
        const ranks=(directory||[]).map(x=>({id:x.id,name:x.name,leader:leaders?.find(p=>p.id===x.leader_id)?.username||'UNKNOWN',members:(allMemberships||[]).filter(m=>m.family_id===x.id).length})).sort((a,b)=>b.members-a.members||a.name.localeCompare(b.name));
        setFamilyRankings(ranks);
      } else setFamilyRankings([]);
    }
  }
  async function saveFamilySpecialty(){
    if(!networkFamily||networkFamily.myRole!=='leader'||criminalOrgBusy)return;
    setCriminalOrgBusy(true);
    const {error}=await supabase.rpc('set_family_criminal_specialty',{p_specialty:familySpecialtyDraft});
    setCriminalOrgBusy(false);
    if(error){setFamilyNotice(error.message);return;}
    setFamilyNotice('Family criminal specialty updated.');await refreshFamilyNetwork();
  }
  async function formGangsterCrew(){
    if(!networkFamily||criminalOrgBusy)return;
    setCriminalOrgBusy(true);const {error}=await supabase.rpc('form_gangster_crew');setCriminalOrgBusy(false);
    if(error){setFamilyNotice(error.message);return;}
    setFamilyNotice('Gangster crew officially formed.');await refreshFamilyNetwork();
  }
  async function claimGodfather(){
    if(criminalOrgBusy)return;setCriminalOrgBusy(true);
    const {error}=await supabase.rpc('claim_family_godfather');setCriminalOrgBusy(false);
    if(error){setFamilyNotice(error.message);return;}
    setFamilyNotice('Godfather title confirmed by the server.');await refreshFamilyNetwork();
  }
  async function createOnlineFamily(){
    if(!session?.user?.id)return;
    const name=familyQuery.trim();
    if(name.length<3||name.length>32){setFamilyNotice('Family name must contain 3 to 32 characters.');return;}
    if(networkFamily){setFamilyNotice('Leave your current family before creating another.');return;}
    const {data:family,error}=await supabase.from('families').insert({name,leader_id:session.user.id,created_by:session.user.id}).select().single();
    if(error){setFamilyNotice(error.code==='23505'?'That family name is already taken.':error.message);return;}
    const {error:je}=await supabase.from('family_memberships').insert({family_id:family.id,user_id:session.user.id,role:'leader'});
    if(je){await supabase.from('families').delete().eq('id',family.id);setFamilyNotice(je.message);return;}
    setFamilyQuery('');setFamilyNotice('Family created. You are its leader.');await refreshFamilyNetwork();
  }
  async function joinOnlineFamily(id){
    if(!session?.user?.id||networkFamily)return;
    const {error}=await supabase.from('family_memberships').insert({family_id:id,user_id:session.user.id,role:'member'});
    if(error){setFamilyNotice(error.code==='23505'?'You already belong to a family.':error.message);return;}
    setFamilyNotice('Welcome to your new family.');await refreshFamilyNetwork();
  }
  async function challengeOnlineFamily(targetId){
    if(!networkFamily||networkFamily.myRole!=='leader'){setFamilyNotice('Only your online family leader can declare a war.');return;}
    const {data,error}=await supabase.rpc('create_family_battle',{p_target_family_id:targetId});
    if(error){setFamilyNotice(error.message);return;}
    setFamilyNotice('War challenge sent. Waiting for the rival leader to respond.');
    await refreshFamilyNetwork();
  }
  async function respondOnlineBattle(battleId,accept){
    const {error}=await supabase.rpc('respond_family_battle',{p_battle_id:battleId,p_accept:accept});
    if(error){setFamilyNotice(error.message);return;}
    setFamilyNotice(accept?'War accepted. Battle result has been recorded.':'War challenge declined.');
    await refreshFamilyNetwork();
  }
  async function manageOnlineMember(userId,action){
    if(!networkFamily||networkFamily.myRole!=='leader')return;
    const {error}=await supabase.rpc('manage_family_member',{p_family_id:networkFamily.id,p_target_user_id:userId,p_action:action});
    if(error){setFamilyNotice(error.message);return;}
    setFamilyNotice(action==='transfer'?'Leadership transferred successfully.':'Member removed from your family.');
    await refreshFamilyNetwork();
  }
  async function leaveOnlineFamily(){
    if(!networkFamily||networkFamily.myRole==='leader'){setFamilyNotice('The leader cannot leave yet. Leadership transfer is not available.');return;}
    const {error}=await supabase.from('family_memberships').delete().eq('user_id',session.user.id).eq('family_id',networkFamily.id);
    if(error){setFamilyNotice(error.message);return;}setFamilyNotice('You left the family.');await refreshFamilyNetwork();
  }
  async function startJob(job) {
    if (!career || Date.now()<jailUntil || activeJob || territoryOperation || activeFamilyBattle || pendingRaid) return;
    const lockReason = jobLock(job);
    if (lockReason) { setNotice(lockReason); return; }
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_regular_job_wallet_v1',{p_job_id:job.id,p_request_id:crypto.randomUUID()});
      if(error){setNotice('Could not start job: '+error.message);return;}
      setActiveJob({id:'job-'+data.id,regularJobId:data.id,title:data.title,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at),cashReward:Number(data.cash_reward)||0,respectReward:Number(data.respect_reward)||0});
      setJobNow(Date.now());setNotice('Your crew is on the move. Stay sharp, Don.');return;
    }
    const driverLevels = familyMembers.filter(m => m.role === 'Driver').reduce((n,m) => n + (m.level || 1), 0);
    const enforcerLevels = familyMembers.filter(m => m.role === 'Enforcer').reduce((n,m) => n + (m.level || 1), 0);
    const accountantLevels = familyMembers.filter(m => m.role === 'Accountant').reduce((n,m) => n + (m.level || 1), 0);
    const duration = Math.max(6000, Math.round(job.duration * Math.max(.6, 1 - driverLevels * .05)));
    const cashReward = Math.round(job.cashReward * (1 + accountantLevels * .08));
    const respectReward = Math.round(job.respectReward * (1 + enforcerLevels * .1));
    const startedAt = Date.now();
    setActiveJob({ id: job.id, title: job.title, scene:job.scene, startedAt, endsAt: startedAt + duration, cashReward, respectReward });
    setJobNow(startedAt);
    setNotice('Your crew is on the move. Stay sharp, Don.');
  }

  async function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;

    if(activeJob.regularJobId && economyMode==='wallet'){
      const {data,error}=await supabase.rpc('resolve_regular_job_wallet_v1',{
        p_operation_id:activeJob.regularJobId,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not settle this job.');return;}
      if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
      if(Number.isFinite(Number(data.respect)))setRespect(Number(data.respect));
      setActiveJob(null);
      setNotice('Job completed. +'+Number(data.amount||0).toLocaleString('en-US')+' cash and +'+Number(data.respect||0).toLocaleString('en-US')+' respect.');
      return;
    }

    if(activeJob.crimeType && economyMode==='wallet'){
      const {data,error}=await supabase.rpc('resolve_crime_operation_wallet_v1',{
        p_operation_id:activeJob.id.replace('crime-',''),p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not settle this operation.');return;}
      if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
      if(Number.isFinite(Number(data.respect)))setRespect(Number(data.respect));
      setCrimeArrests(Number(data.arrests)||0);
      setCrimeCooldowns(data.cooldowns||{});
      setJailUntil(data.jail_until?Date.parse(data.jail_until):0);
      setCriminalRecord(Boolean(data.criminal_record));
      setCareer(data.career_id?{id:data.career_id,rank:Number(data.career_rank)||0}:null);
      if(!data.career_id)setSecondaryCareer(null);
      setActiveJob(null);
      if(data.caught){
        const jailText=data.jailed
          ? ' Prison sentence: '+Math.max(1,Math.round((Date.parse(data.jail_until)-Date.now())/3600000))+' hours.'
          : data.police_intercepted
            ? ' Police units intercepted the operation.'
            : ' Fine: $'+Number(data.fine||0).toLocaleString('en-US')+'.';
        setNotice('BUSTED BY THE POLICE · '+jailText);
      }else{
        setNotice('OPERATION SUCCESSFUL · +$'+Number(data.reward||0).toLocaleString('en-US')+' · +'+Number(data.respect||0)+' RESPECT.');
      }
      return;
    }

    if(activeJob.alertId){
      const {data:alert}=await supabase.from('job_tasks').select('status').eq('id',activeJob.alertId).maybeSingle();
      if(alert?.status==='completed'){
        const {data:saved}=await supabase.from('game_saves').select('save_data').eq('user_id',session.user.id).maybeSingle();
        const d=saved?.save_data||{};
        setCash(Number(d.cash??cash));
        setCrimeArrests(Number(d.crimeArrests??crimeArrests));
        setCrimeCooldowns(d.crimeCooldowns||{});
        setJailUntil(Number(d.jailUntil??0));
        setCriminalRecord(Boolean(d.criminalRecord));
        setCareer(d.career??career);
        setSecondaryCareer(d.secondaryCareer??null);
        setActiveJob(null);
        setNotice('BUSTED · Police intercepted your operation. Your arrest and sentence have been recorded.');
        return;
      }
    }

    if(activeJob.crimeType){
      const crime=crimeOptions.find(x=>x.id===activeJob.crimeType);
      if(!crime){setActiveJob(null);return;}
      const caught=Math.random()*100<crime.chance;
      setCrimeCooldowns(v=>({...v,[crime.id]:Date.now()+crime.cooldown}));
      setActiveJob(null);
      if(caught){
        const arrests=crimeArrests+1;
        const fine=Math.round(crime.fine*Math.min(5,1+(arrests-1)*0.65));
        const jailed=Math.random()<0.5;
        const jailHours=Math.min(72,Math.round((1+Math.random()*5)*Math.pow(1.55,Math.max(0,arrests-1))));
        setCrimeArrests(arrests);
        if(jailed){
          setJailUntil(Date.now()+jailHours*60*60*1000);
          setNotice('BUSTED BY THE POLICE · Prison sentence: '+jailHours+' hours. Repeat arrests increase the sentence.');
        }else{
          setCash(v=>Math.max(0,v-fine));
          setNotice('BUSTED BY THE POLICE · Fine $ '+fine.toLocaleString('en-US')+'. Repeat arrests increase the penalty.');
        }
        if(['municipal','bank','police'].includes(career?.id)){setCareer(null);setSecondaryCareer(null);}
      }else{
        setCash(v=>v+crime.reward);setRespect(v=>v+crime.respect);
        if(career?.id==='criminal')setCareer(v=>({...v,rank:Math.min(3,(v?.rank||1)+(crime.rank===(v?.rank||1)?1:0))}));
        setNotice(crime.title.toUpperCase()+' SUCCESSFUL · +'+crime.reward.toLocaleString('en-US')+' · +'+crime.respect+' RESPECT.');
      }
      return;
    }

    const cashReward=activeJob.cashReward??1800;
    const respectReward=activeJob.respectReward??5;
    setCash(v=>v+cashReward);
    setRespect(v=>v+respectReward);
    setActiveJob(null);
    setNotice('Job completed. +'+cashReward.toLocaleString('en-US')+' cash and +'+respectReward+' respect.');
  }

  async function loadRealEstateDashboard(){
    if(!session?.user?.id)return;
    const [{data:units},{data:agents},{data:listings},{data:myOffice}]=await Promise.all([
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',session.user.id).order('unit_number'),
      supabase.from('player_commercial_offices').select('user_id,unit_id').eq('office_type','real_estate').eq('status','active'),
      supabase.from('real_estate_mandates').select('*').order('created_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle()
    ]);
    setRealEstateUnits(units||[]);setRealEstateAgents(agents||[]);setRealEstateListings(listings||[]);setRealEstateMyAgency(myOffice?.office_type==='real_estate');
  }
  async function registerRealEstateAgency(){
    setRealEstateBusy(true);const {error}=await supabase.rpc('register_real_estate_agent_v1');setRealEstateBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Real-estate agency registered. You can now receive exclusive property mandates.');await loadRealEstateDashboard();
  }
  async function grantRealEstateMandate(){
    const price=Number(realEstatePrice);
    if(!realEstateUnitId||!realEstateAgentId||!Number.isSafeInteger(price)||price<=0)return;
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('grant_real_estate_mandate_v1',{p_unit_id:realEstateUnitId,p_agent_id:realEstateAgentId,p_asking_price:price,p_request_id:crypto.randomUUID()});
    setRealEstateBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Exclusive sale mandate granted to the selected agency.');setRealEstatePrice('');await loadRealEstateDashboard();
  }
  async function revokeRealEstateMandate(id){
    setRealEstateBusy(true);const {error}=await supabase.rpc('revoke_real_estate_mandate_v1',{p_mandate_id:id});setRealEstateBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Agency mandate revoked.');await loadRealEstateDashboard();
  }
  async function buyRealEstateListing(id){
    setRealEstateBusy(true);const {data,error}=await supabase.rpc('buy_real_estate_listing_v1',{p_mandate_id:id,p_request_id:crypto.randomUUID()});setRealEstateBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Property purchased through agency. Owner and agent shares were settled by the server.');await loadRealEstateDashboard();
  }

  async function loadTaxiDashboard(){
    if(!session?.user?.id)return;
    const [{data:vehicles},{data:fleet},{data:office}] = await Promise.all([
      supabase.from('player_vehicles').select('*').eq('owner_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('taxi_fleet').select('*,vehicle:player_vehicles(*)').eq('company_id',session.user.id).order('added_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle()
    ]);
    const {data:contracts}=await supabase.from('taxi_rental_contracts').select('*,vehicle:player_vehicles(*)').or('vehicle_owner_id.eq.'+session.user.id+',taxi_company_id.eq.'+session.user.id).order('created_at',{ascending:false});
    setTaxiVehicles(vehicles||[]);setTaxiFleet(fleet||[]);setTaxiCompany(office?.office_type==='taxi');setTaxiContracts(contracts||[]);
  }
  async function registerTaxiCompany(){
    setTaxiBusy(true);const {error}=await supabase.rpc('register_taxi_company_v1');setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Taxi company registered. Add five active vehicles to qualify for daily base revenue.');await loadTaxiDashboard();
  }
  async function addTaxiVehicle(){
    if(!taxiModelDraft.trim()||!taxiPlateDraft.trim())return;
    setTaxiBusy(true);const {data,error}=await supabase.rpc('register_player_vehicle_v1',{p_make_model:taxiModelDraft.trim(),p_plate:taxiPlateDraft.trim()});
    if(error){setTaxiBusy(false);setNotice(error.message);return;}
    const added=await supabase.rpc('add_owned_vehicle_to_taxi_fleet_v1',{p_vehicle_id:data.vehicle_id});setTaxiBusy(false);
    if(added.error){setNotice('Vehicle registered, but could not join fleet: '+added.error.message);await loadTaxiDashboard();return;}
    setTaxiModelDraft('');setTaxiPlateDraft('');setNotice('Vehicle added to the active taxi fleet.');await loadTaxiDashboard();
  }
  async function offerTaxiRental(){
    const rent=Number(taxiDailyRent),days=Number(taxiDuration);
    if(!taxiSelectedVehicle||!taxiTargetCompany.trim()||!Number.isSafeInteger(rent)||rent<0||!Number.isInteger(days)||days<1||days>365)return;
    setTaxiBusy(true);
    const {error}=await supabase.rpc('offer_taxi_vehicle_rental_v1',{p_vehicle_id:taxiSelectedVehicle,p_taxi_company_id:taxiTargetCompany.trim(),p_daily_rent:rent,p_duration_days:days});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setTaxiTargetCompany('');setTaxiDailyRent('');setNotice('Rental offer created. The taxi company must accept it before the vehicle enters its fleet.');await loadTaxiDashboard();
  }
  async function settleTaxiRent(contractId){
    setTaxiBusy(true);
    const {data,error}=await supabase.rpc('settle_taxi_rental_day_v1',{p_contract_id:contractId,p_request_id:crypto.randomUUID()});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setCash(v=>Math.max(0,v-Number(data.paid||0)));
    setNotice('Daily vehicle rent paid: $'+Number(data.paid||0).toLocaleString('en-US'));
    await loadTaxiDashboard();
  }

  async function acceptTaxiRental(contractId){
    setTaxiBusy(true);
    const {error}=await supabase.rpc('accept_taxi_vehicle_rental_v1',{p_contract_id:contractId});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Rental accepted. The vehicle is now in your active fleet.');
    await loadTaxiDashboard();
  }
  async function claimTaxiBase(){
    setTaxiBusy(true);const {data,error}=await supabase.rpc('claim_taxi_daily_base_v1',{p_request_id:crypto.randomUUID()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Daily taxi base revenue claimed: $' + Number(data.amount || 0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}<button className={jobSubTab==='taxi'?'active':''} onClick={()=>{setJobSubTab('taxi');loadTaxiDashboard();}}>TAXI COMPANY</button><button className={jobSubTab==='realestate'?'active':''} onClick={()=>{setJobSubTab('realestate');loadRealEstateDashboard();}}>REAL ESTATE</button></div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='realestate'&&<div className="job-specialty-view real-estate-dashboard">
        <p className="eyebrow">PROPERTY DIVISION · REAL ESTATE AGENCY</p><h2>Real Estate Management</h2>
        <p className="muted">Owners may release property immediately for 50% of its listed value, or grant one exclusive sale mandate to an active agency. Agency transactions distribute 90% to the owner and 10% to the agent.</p>
        <div className="taxi-summary"><div><span>ACTIVE AGENCIES</span><b>{realEstateAgents.length}</b></div><div><span>ACTIVE LISTINGS</span><b>{realEstateListings.filter(x=>x.status==='active').length}</b></div></div>
        {!realEstateMyAgency&&<><p className="muted">To receive mandates, own one active commercial office and register it as a real-estate agency.</p><button className="gold-button" disabled={realEstateBusy} onClick={registerRealEstateAgency}>REGISTER COMMERCIAL OFFICE AS AGENCY</button></>}
        <h3 className="family-section-title">GRANT AN EXCLUSIVE SALE MANDATE</h3>
        {realEstateUnits.length===0?<div className="empty-crew">You have no owned residential units available to list.</div>:<div className="taxi-vehicle-form"><select value={realEstateUnitId} onChange={e=>setRealEstateUnitId(e.target.value)}><option value="">Select your property</option>{realEstateUnits.map(u=><option key={u.id} value={u.id}>Unit {u.unit_number} · Floor {u.floor_number} · $ {Number(u.price).toLocaleString('en-US')}</option>)}</select><select value={realEstateAgentId} onChange={e=>setRealEstateAgentId(e.target.value)}><option value="">Select active agency</option>{realEstateAgents.filter(a=>a.user_id!==session.user.id).map(a=><option key={a.user_id} value={a.user_id}>Agency · {a.user_id.slice(0,8)}</option>)}</select><input type="number" min="1" step="1" value={realEstatePrice} onChange={e=>setRealEstatePrice(e.target.value)} placeholder="Final asking price"/><button className="gold-button" disabled={realEstateBusy||!realEstateUnitId||!realEstateAgentId||!realEstatePrice.trim()} onClick={grantRealEstateMandate}>GRANT EXCLUSIVE MANDATE</button></div>}
        <h3 className="family-section-title">PROPERTY MARKET</h3>
        {realEstateListings.filter(x=>x.status==='active').length===0?<div className="empty-crew">No agency listings are available yet.</div>:<div className="taxi-fleet-list">{realEstateListings.filter(x=>x.status==='active').map(item=><article className="taxi-fleet-item" key={item.id}><b>Property listing</b><span>Asking price: $ {Number(item.asking_price).toLocaleString('en-US')}</span><small>AGENT {item.agent_id.slice(0,8)} · OWNER {item.owner_id.slice(0,8)}</small>{item.owner_id===session.user.id?<button className="gold-button" disabled={realEstateBusy} onClick={()=>revokeRealEstateMandate(item.id)}>REVOKE MANDATE</button>:<button className="gold-button" disabled={realEstateBusy||cash<Number(item.asking_price)} onClick={()=>buyRealEstateListing(item.id)}>BUY PROPERTY</button>}</article>)}</div>}
        <div className="notice">{notice}</div>
      </div>}
      {jobSubTab==='taxi'&&<div className="job-specialty-view taxi-dashboard">
        <p className="eyebrow">TRANSPORT DIVISION · TAXI COMPANY</p><h2>Taxi Fleet Management</h2>
        <p className="muted">Register a commercial office as a taxi company and add vehicles you own. Daily base revenue requires five eligible active taxis. Rates are controlled by city administration.</p>
        {!taxiCompany?<><div className="empty-crew">An active commercial office is required. Each player may operate only one commercial office.</div><button className="gold-button" disabled={taxiBusy} onClick={registerTaxiCompany}>REGISTER THIS OFFICE AS TAXI COMPANY</button></>:<>
          <div className="taxi-summary"><div><span>ACTIVE FLEET</span><b>{taxiFleet.filter(v=>v.status==='active').length} / 5 MINIMUM</b></div><div><span>OWNED VEHICLES</span><b>{taxiVehicles.length}</b></div></div>
          <h3 className="family-section-title">REGISTER COMPANY VEHICLE</h3><div className="taxi-vehicle-form"><input value={taxiModelDraft} onChange={e=>setTaxiModelDraft(e.target.value)} placeholder="Vehicle make and model"/><input value={taxiPlateDraft} onChange={e=>setTaxiPlateDraft(e.target.value)} placeholder="Plate / registration"/><button className="gold-button" disabled={taxiBusy||!taxiModelDraft.trim()||!taxiPlateDraft.trim()} onClick={addTaxiVehicle}>REGISTER & ADD TO FLEET</button></div>
          <h3 className="family-section-title">PLAYER VEHICLE RENTALS</h3>
          <p className="muted">Vehicle owners can offer a rental contract to a taxi company. Enter the company player ID and agree on daily rent and contract duration.</p>
          <div className="taxi-vehicle-form"><select value={taxiSelectedVehicle} onChange={e=>setTaxiSelectedVehicle(e.target.value)}><option value="">Select your vehicle</option>{taxiVehicles.map(v=><option key={v.id} value={v.id}>{v.make_model} · {v.plate}</option>)}</select><input value={taxiTargetCompany} onChange={e=>setTaxiTargetCompany(e.target.value)} placeholder="Taxi company player ID"/><input type="number" min="0" step="1" value={taxiDailyRent} onChange={e=>setTaxiDailyRent(e.target.value)} placeholder="Daily rent"/><input type="number" min="1" max="365" step="1" value={taxiDuration} onChange={e=>setTaxiDuration(e.target.value)} placeholder="Duration (days)"/><button className="gold-button" disabled={taxiBusy||!taxiSelectedVehicle||!taxiTargetCompany.trim()||taxiDailyRent.trim()===''} onClick={offerTaxiRental}>OFFER VEHICLE RENTAL</button></div>
          {taxiContracts.filter(c=>c.taxi_company_id===session.user.id&&c.status==='active'&&!taxiFleet.some(f=>f.rental_contract_id===c.id)).map(c=><div className="taxi-fleet-item" key={c.id}><b>Rental offer · {c.vehicle?.make_model||'Vehicle'}</b><span>Owner: {c.vehicle_owner_id} · $ {Number(c.daily_rent).toLocaleString('en-US')}/day</span><small>ENDS {new Date(c.ends_at).toLocaleDateString()}</small><button className="gold-button" disabled={taxiBusy} onClick={()=>acceptTaxiRental(c.id)}>ACCEPT RENTAL</button></div>)}
          <h3 className="family-section-title">ACTIVE TAXI FLEET</h3>{taxiFleet.length===0?<div className="empty-crew">No vehicles in your fleet yet.</div>:<div className="taxi-fleet-list">{taxiFleet.map(item=><div className="taxi-fleet-item" key={item.id}><b>{item.vehicle?.make_model||'Vehicle'}</b><span>{item.vehicle?.plate||'—'} · {item.ownership_type==='rented'?'RENTED':'COMPANY OWNED'}</span><small>{item.status.toUpperCase()} · CONDITION {item.vehicle?.condition_percent??'—'}%</small>{item.ownership_type==='rented'&&<button className="gold-button" disabled={taxiBusy} onClick={()=>settleTaxiRent(item.rental_contract_id)}>PAY TODAY'S RENT</button>}</div>)}</div>}
          <button className="gold-button" disabled={taxiBusy||taxiFleet.filter(v=>v.status==='active').length<5} onClick={claimTaxiBase}>CLAIM DAILY BASE REVENUE</button>
          <p className="muted">The server enforces the five-vehicle minimum and one daily claim. Rental contracts and driver operations are the next implementation increment.</p>
        </>}
        <div className="notice">{notice}</div>
      </div>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>TAXI COMPANY ECONOMY</h4>
              <p className="inflation-preview">Configure daily base income per active taxi and fixed revenue per completed ride. Leave values unset until balancing is approved. Ride settlement remains disabled until dispatch validation is implemented.</p>
              <div className="inflation-config-grid"><label>DAILY BASE / TAXI<input type="number" min="0" step="1" value={taxiDailyBaseDraft} onChange={e=>setTaxiDailyBaseDraft(e.target.value)} placeholder="Not configured"/></label><label>FARE / COMPLETED RIDE<input type="number" min="0" step="1" value={taxiRideFareDraft} onChange={e=>setTaxiRideFareDraft(e.target.value)} placeholder="Not configured"/></label></div>
              <button className="gold-button" disabled={inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''} onClick={saveTaxiRates}>{inflationBusy?'SAVING…':'SAVE TAXI RATES'}</button>
              {taxiRateMessage&&<p className="inflation-feedback" role="status">{taxiRateMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+Number(data.amount||0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}</div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+Number(data.amount||0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}<button className={jobSubTab==='taxi'?'active':''} onClick={()=>{setJobSubTab('taxi');loadTaxiDashboard();}}>TAXI COMPANY</button></div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='taxi'&&<div className="job-specialty-view taxi-dashboard">
        <p className="eyebrow">TRANSPORT DIVISION · TAXI COMPANY</p><h2>Taxi Fleet Management</h2>
        <p className="muted">Register a commercial office as a taxi company and add vehicles you own. Daily base revenue requires five eligible active taxis. Rates are controlled by city administration.</p>
        {!taxiCompany?<><div className="empty-crew">An active commercial office is required. Each player may operate only one commercial office.</div><button className="gold-button" disabled={taxiBusy} onClick={registerTaxiCompany}>REGISTER THIS OFFICE AS TAXI COMPANY</button></>:<>
          <div className="taxi-summary"><div><span>ACTIVE FLEET</span><b>{taxiFleet.filter(v=>v.status==='active').length} / 5 MINIMUM</b></div><div><span>OWNED VEHICLES</span><b>{taxiVehicles.length}</b></div></div>
          <h3 className="family-section-title">REGISTER COMPANY VEHICLE</h3><div className="taxi-vehicle-form"><input value={taxiModelDraft} onChange={e=>setTaxiModelDraft(e.target.value)} placeholder="Vehicle make and model"/><input value={taxiPlateDraft} onChange={e=>setTaxiPlateDraft(e.target.value)} placeholder="Plate / registration"/><button className="gold-button" disabled={taxiBusy||!taxiModelDraft.trim()||!taxiPlateDraft.trim()} onClick={addTaxiVehicle}>REGISTER & ADD TO FLEET</button></div>
          <h3 className="family-section-title">ACTIVE TAXI FLEET</h3>{taxiFleet.length===0?<div className="empty-crew">No vehicles in your fleet yet.</div>:<div className="taxi-fleet-list">{taxiFleet.map(item=><div className="taxi-fleet-item" key={item.id}><b>{item.vehicle?.make_model||'Vehicle'}</b><span>{item.vehicle?.plate||'—'} · {item.ownership_type==='rented'?'RENTED':'COMPANY OWNED'}</span><small>{item.status.toUpperCase()} · CONDITION {item.vehicle?.condition_percent??'—'}%</small></div>)}</div>}
          <button className="gold-button" disabled={taxiBusy||taxiFleet.filter(v=>v.status==='active').length<5} onClick={claimTaxiBase}>CLAIM DAILY BASE REVENUE</button>
          <p className="muted">The server enforces the five-vehicle minimum and one daily claim. Rental contracts and driver operations are the next implementation increment.</p>
        </>}
        <div className="notice">{notice}</div>
      </div>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>TAXI COMPANY ECONOMY</h4>
              <p className="inflation-preview">Configure daily base income per active taxi and fixed revenue per completed ride. Leave values unset until balancing is approved. Ride settlement remains disabled until dispatch validation is implemented.</p>
              <div className="inflation-config-grid"><label>DAILY BASE / TAXI<input type="number" min="0" step="1" value={taxiDailyBaseDraft} onChange={e=>setTaxiDailyBaseDraft(e.target.value)} placeholder="Not configured"/></label><label>FARE / COMPLETED RIDE<input type="number" min="0" step="1" value={taxiRideFareDraft} onChange={e=>setTaxiRideFareDraft(e.target.value)} placeholder="Not configured"/></label></div>
              <button className="gold-button" disabled={inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''} onClick={saveTaxiRates}>{inflationBusy?'SAVING…':'SAVE TAXI RATES'}</button>
              {taxiRateMessage&&<p className="inflation-feedback" role="status">{taxiRateMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+Number(data.amount||0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}</div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+Number(data.paid||0).toLocaleString('en-US'));await loadTaxiDashboard();
  }
  async function acceptTaxiRental(contractId){
    setTaxiBusy(true);const {error}=await supabase.rpc('accept_taxi_vehicle_rental_v1',{p_contract_id:contractId});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Rental accepted. The vehicle is now in your active fleet.');await loadTaxiDashboard();
  }

  async function claimTaxiBase(){
    setTaxiBusy(true);const {data,error}=await supabase.rpc('claim_taxi_daily_base_v1',{p_request_id:crypto.randomUUID()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Daily taxi base revenue claimed: $' + Number(data.amount || 0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}<button className={jobSubTab==='taxi'?'active':''} onClick={()=>{setJobSubTab('taxi');loadTaxiDashboard();}}>TAXI COMPANY</button></div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='taxi'&&<div className="job-specialty-view taxi-dashboard">
        <p className="eyebrow">TRANSPORT DIVISION · TAXI COMPANY</p><h2>Taxi Fleet Management</h2>
        <p className="muted">Register a commercial office as a taxi company and add vehicles you own. Daily base revenue requires five eligible active taxis. Rates are controlled by city administration.</p>
        {!taxiCompany?<><div className="empty-crew">An active commercial office is required. Each player may operate only one commercial office.</div><button className="gold-button" disabled={taxiBusy} onClick={registerTaxiCompany}>REGISTER THIS OFFICE AS TAXI COMPANY</button></>:<>
          <div className="taxi-summary"><div><span>ACTIVE FLEET</span><b>{taxiFleet.filter(v=>v.status==='active').length} / 5 MINIMUM</b></div><div><span>OWNED VEHICLES</span><b>{taxiVehicles.length}</b></div></div>
          <h3 className="family-section-title">REGISTER COMPANY VEHICLE</h3><div className="taxi-vehicle-form"><input value={taxiModelDraft} onChange={e=>setTaxiModelDraft(e.target.value)} placeholder="Vehicle make and model"/><input value={taxiPlateDraft} onChange={e=>setTaxiPlateDraft(e.target.value)} placeholder="Plate / registration"/><button className="gold-button" disabled={taxiBusy||!taxiModelDraft.trim()||!taxiPlateDraft.trim()} onClick={addTaxiVehicle}>REGISTER & ADD TO FLEET</button></div>
          <h3 className="family-section-title">PLAYER VEHICLE RENTALS</h3>
          <p className="muted">Vehicle owners can offer a rental contract to a taxi company. Enter the company player ID and agree on daily rent and contract duration.</p>
          <div className="taxi-vehicle-form"><select value={taxiSelectedVehicle} onChange={e=>setTaxiSelectedVehicle(e.target.value)}><option value="">Select your vehicle</option>{taxiVehicles.map(v=><option key={v.id} value={v.id}>{v.make_model} · {v.plate}</option>)}</select><input value={taxiTargetCompany} onChange={e=>setTaxiTargetCompany(e.target.value)} placeholder="Taxi company player ID"/><input type="number" min="0" step="1" value={taxiDailyRent} onChange={e=>setTaxiDailyRent(e.target.value)} placeholder="Daily rent"/><input type="number" min="1" max="365" step="1" value={taxiDuration} onChange={e=>setTaxiDuration(e.target.value)} placeholder="Duration (days)"/><button className="gold-button" disabled={taxiBusy||!taxiSelectedVehicle||!taxiTargetCompany.trim()||taxiDailyRent.trim()===''} onClick={offerTaxiRental}>OFFER VEHICLE RENTAL</button></div>
          {taxiContracts.filter(c=>c.taxi_company_id===session.user.id&&c.status==='active'&&!taxiFleet.some(f=>f.rental_contract_id===c.id)).map(c=><div className="taxi-fleet-item" key={c.id}><b>Rental offer · {c.vehicle?.make_model||'Vehicle'}</b><span>Owner: {c.vehicle_owner_id} · $ {Number(c.daily_rent).toLocaleString('en-US')}/day</span><small>ENDS {new Date(c.ends_at).toLocaleDateString()}</small><button className="gold-button" disabled={taxiBusy} onClick={()=>acceptTaxiRental(c.id)}>ACCEPT RENTAL</button></div>)}
          <h3 className="family-section-title">ACTIVE TAXI FLEET</h3>{taxiFleet.length===0?<div className="empty-crew">No vehicles in your fleet yet.</div>:<div className="taxi-fleet-list">{taxiFleet.map(item=><div className="taxi-fleet-item" key={item.id}><b>{item.vehicle?.make_model||'Vehicle'}</b><span>{item.vehicle?.plate||'—'} · {item.ownership_type==='rented'?'RENTED':'COMPANY OWNED'}</span><small>{item.status.toUpperCase()} · CONDITION {item.vehicle?.condition_percent??'—'}%</small></div>)}</div>}
          <button className="gold-button" disabled={taxiBusy||taxiFleet.filter(v=>v.status==='active').length<5} onClick={claimTaxiBase}>CLAIM DAILY BASE REVENUE</button>
          <p className="muted">The server enforces the five-vehicle minimum and one daily claim. Rental contracts and driver operations are the next implementation increment.</p>
        </>}
        <div className="notice">{notice}</div>
      </div>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>TAXI COMPANY ECONOMY</h4>
              <p className="inflation-preview">Configure daily base income per active taxi and fixed revenue per completed ride. Leave values unset until balancing is approved. Ride settlement remains disabled until dispatch validation is implemented.</p>
              <div className="inflation-config-grid"><label>DAILY BASE / TAXI<input type="number" min="0" step="1" value={taxiDailyBaseDraft} onChange={e=>setTaxiDailyBaseDraft(e.target.value)} placeholder="Not configured"/></label><label>FARE / COMPLETED RIDE<input type="number" min="0" step="1" value={taxiRideFareDraft} onChange={e=>setTaxiRideFareDraft(e.target.value)} placeholder="Not configured"/></label></div>
              <button className="gold-button" disabled={inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''} onClick={saveTaxiRates}>{inflationBusy?'SAVING…':'SAVE TAXI RATES'}</button>
              {taxiRateMessage&&<p className="inflation-feedback" role="status">{taxiRateMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+Number(data.amount||0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}</div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+Number(data.amount||0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}<button className={jobSubTab==='taxi'?'active':''} onClick={()=>{setJobSubTab('taxi');loadTaxiDashboard();}}>TAXI COMPANY</button></div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='taxi'&&<div className="job-specialty-view taxi-dashboard">
        <p className="eyebrow">TRANSPORT DIVISION · TAXI COMPANY</p><h2>Taxi Fleet Management</h2>
        <p className="muted">Register a commercial office as a taxi company and add vehicles you own. Daily base revenue requires five eligible active taxis. Rates are controlled by city administration.</p>
        {!taxiCompany?<><div className="empty-crew">An active commercial office is required. Each player may operate only one commercial office.</div><button className="gold-button" disabled={taxiBusy} onClick={registerTaxiCompany}>REGISTER THIS OFFICE AS TAXI COMPANY</button></>:<>
          <div className="taxi-summary"><div><span>ACTIVE FLEET</span><b>{taxiFleet.filter(v=>v.status==='active').length} / 5 MINIMUM</b></div><div><span>OWNED VEHICLES</span><b>{taxiVehicles.length}</b></div></div>
          <h3 className="family-section-title">REGISTER COMPANY VEHICLE</h3><div className="taxi-vehicle-form"><input value={taxiModelDraft} onChange={e=>setTaxiModelDraft(e.target.value)} placeholder="Vehicle make and model"/><input value={taxiPlateDraft} onChange={e=>setTaxiPlateDraft(e.target.value)} placeholder="Plate / registration"/><button className="gold-button" disabled={taxiBusy||!taxiModelDraft.trim()||!taxiPlateDraft.trim()} onClick={addTaxiVehicle}>REGISTER & ADD TO FLEET</button></div>
          <h3 className="family-section-title">ACTIVE TAXI FLEET</h3>{taxiFleet.length===0?<div className="empty-crew">No vehicles in your fleet yet.</div>:<div className="taxi-fleet-list">{taxiFleet.map(item=><div className="taxi-fleet-item" key={item.id}><b>{item.vehicle?.make_model||'Vehicle'}</b><span>{item.vehicle?.plate||'—'} · {item.ownership_type==='rented'?'RENTED':'COMPANY OWNED'}</span><small>{item.status.toUpperCase()} · CONDITION {item.vehicle?.condition_percent??'—'}%</small></div>)}</div>}
          <button className="gold-button" disabled={taxiBusy||taxiFleet.filter(v=>v.status==='active').length<5} onClick={claimTaxiBase}>CLAIM DAILY BASE REVENUE</button>
          <p className="muted">The server enforces the five-vehicle minimum and one daily claim. Rental contracts and driver operations are the next implementation increment.</p>
        </>}
        <div className="notice">{notice}</div>
      </div>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>TAXI COMPANY ECONOMY</h4>
              <p className="inflation-preview">Configure daily base income per active taxi and fixed revenue per completed ride. Leave values unset until balancing is approved. Ride settlement remains disabled until dispatch validation is implemented.</p>
              <div className="inflation-config-grid"><label>DAILY BASE / TAXI<input type="number" min="0" step="1" value={taxiDailyBaseDraft} onChange={e=>setTaxiDailyBaseDraft(e.target.value)} placeholder="Not configured"/></label><label>FARE / COMPLETED RIDE<input type="number" min="0" step="1" value={taxiRideFareDraft} onChange={e=>setTaxiRideFareDraft(e.target.value)} placeholder="Not configured"/></label></div>
              <button className="gold-button" disabled={inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''} onClick={saveTaxiRates}>{inflationBusy?'SAVING…':'SAVE TAXI RATES'}</button>
              {taxiRateMessage&&<p className="inflation-feedback" role="status">{taxiRateMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+Number(data.amount||0).toLocaleString('en-US'));
  }

  async function confirmCareer(){
    const option=careerOptions.find(x=>x.id===careerPreview);
    if(!option||activeJob||Date.now()<jailUntil)return;
    const requestedSecondary=option.id==='bank'&&secondaryCareer==='property'?'property':null;
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('confirm_player_career_wallet_v1',{
        p_career_id:option.id,p_secondary_career:requestedSecondary,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice('Career confirmation failed: '+error.message);return;}
      setCareer({id:data.career_id,rank:data.career_rank});
      setSecondaryCareer(data.secondary_career||null);
      setCareerPayAt(data.next_pay_at?Date.parse(data.next_pay_at):Date.now());
      if(data.criminal_record)setCriminalRecord(true);
    }else{
      if(criminalRecord&&option.id!=='criminal'){setNotice('A criminal record permanently blocks government employment.');return;}
      setCareer({id:option.id,rank:career?.id===option.id?(career.rank||0):(option.id==='criminal'?1:0)});
      setSecondaryCareer(requestedSecondary);
      setCareerPayAt(Date.now());if(option.id==='criminal')setCriminalRecord(true);
    }
    setJobSubTab('specialty');
    setNotice(`${option.title.toUpperCase()} CONFIRMED. Your career is now active.`);
  }
  async function loadSpecialtyTasks(){
    if(!career||!session?.user?.id)return;
    if(career.id==='police'){
      const {data,error}=await supabase.from('job_tasks').select('*').eq('task_type','theft').eq('status','open').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(12);
      if(!error)setPoliceAlerts(data||[]);
    } else if(career.id==='bank'||career.id==='municipal'){
      const {data,error}=await supabase.rpc('get_or_create_staff_task',{p_type:career.id});
      if(!error)setSpecialtyTask(data);else setNotice('Could not load work task: '+error.message);
    }
  }
  async function acceptSpecialtyTask(task){
    setSpecialtyBusy(true);
    const {data,error}=await supabase.rpc('claim_job_task',{p_task_id:task.id});
    setSpecialtyBusy(false);
    if(error){setNotice(error.message);loadSpecialtyTasks();return false;}
    setClaimedSpecialtyTask(data);setSpecialtyTask(data);setNotice('Task assigned. Complete the duty to receive your bonus.');return true;
  }
  async function completeSpecialtyTaskWallet(task){
    const {data,error}=await supabase.rpc('complete_job_task_wallet_v1',{
      p_task_id:task.id,p_request_id:crypto.randomUUID()
    });
    if(error)throw error;
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    if(Number.isFinite(Number(data?.respect)))setRespect(Number(data.respect));
    return data;
  }
  async function respondToPoliceAlert(task){
    const accepted=await acceptSpecialtyTask(task);if(!accepted)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(task);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:task.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));setRespect(v=>v+3);
      }
      setClaimedSpecialtyTask(null);
      setNotice('ARREST CONFIRMED · POLICE BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
    }catch(error){setNotice(error.message||'Could not complete the police task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function finishSpecialtyTask(){
    if(!claimedSpecialtyTask)return;
    setSpecialtyBusy(true);
    try{
      let data;
      if(economyMode==='wallet'){
        data=await completeSpecialtyTaskWallet(claimedSpecialtyTask);
      }else{
        const result=await supabase.rpc('complete_job_task',{p_task_id:claimedSpecialtyTask.id});
        if(result.error)throw result.error;
        data=result.data;
        setCash(v=>v+Number(data?.reward||0));
        if(data?.task_type==='theft')setRespect(v=>v+3);
      }
      setNotice('DUTY COMPLETE · BONUS +$'+Number(data?.reward||0).toLocaleString('en-US'));
      setClaimedSpecialtyTask(null);setSpecialtyTask(null);loadSpecialtyTasks();
    }catch(error){setNotice(error.message||'Could not complete this task.');}
    finally{setSpecialtyBusy(false);}
  }
  async function startCrime(crime){
    if(!career||activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
    if(crime.familySpecialty&&economyMode!=='wallet'){setNotice('This family trade operation is locked until the secure wallet economy is activated.');return;}
    if(economyMode==='wallet'){
      const {data,error}=await supabase.rpc('start_crime_operation_wallet_v1',{
        p_crime_type:crime.id,p_request_id:crypto.randomUUID()
      });
      if(error){setNotice(error.message||'Could not start this operation.');return;}
      setActiveJob({id:'crime-'+data.id,title:data.title,crimeType:data.crime_type,alertId:data.alert_id,scene:data.scene,startedAt:Date.parse(data.started_at),endsAt:Date.parse(data.ends_at)});
      setJobNow(Date.now());setNotice(data.title.toUpperCase()+' STARTED. Police units have been alerted.');
      return;
    }
    if(career.id==='police'){setNotice('Police officers cannot take part in criminal operations.');return;}
    if(crime.rank>1&&(career.id!=='criminal'||(career.rank||1)<crime.rank)){setNotice('Advance through the previous criminal stage first.');return;}
    if(career.id!=='criminal'&&crime.rank>1){setNotice('Only the criminal career can progress to home and bank robberies.');return;}
    if((crimeCooldowns[crime.id]||0)>Date.now()){setNotice('This operation is cooling down.');return;}
    const startedAt=Date.now();
    const begin=async()=>{
      const {data,error}=await supabase.rpc('create_theft_alert',{p_title:crime.title+' in progress',p_description:'Police response requested: reported '+crime.title.toLowerCase()+'.',p_reward:crime.rank===3?1200:crime.rank===2?700:350,p_duration_seconds:Math.round(crime.duration/1000)});
      const alertId=error?null:data;if(error)console.warn('Police alert was not created:',error.message);
      setActiveJob({id:'crime-'+crime.id,title:crime.title,crimeType:crime.id,alertId,scene:crime.id==='bank-heist'?'surveillance':crime.id==='home-robbery'?'car':'street',startedAt,endsAt:startedAt+crime.duration,cashReward:crime.reward,respectReward:crime.respect});
      setJobNow(startedAt);setNotice(crime.title.toUpperCase()+' STARTED. Police units have been alerted.');
    };
    begin();
  }

  if (recoveryMode) return <ResetPassword onComplete={() => { window.history.replaceState({}, document.title, window.location.pathname + window.location.search); setRecoveryMode(false); }} />;
  if (authLoading) return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">NC</div><h1>NEXORA CITY</h1><p>CONNECTING TO THE FAMILY...</p></div></div>;
  if (!session) return <AuthGate />;

  return <main className={`app ${tab === 'city' ? 'game-app' : 'menu-app'}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark">NC</div><div><strong>NEXORA CITY</strong><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span></div></div>
      
    </header>
    {tab !== 'city' && <section className="hero">
      <div><p className="eyebrow">THE CITY IS YOURS TO TAKE</p><h1>WELCOME BACK, <em>DON.</em></h1><p className="sub">Build your family. Control the streets. Become a legend.</p></div>
      <div className="season"><span>SEASON 01</span><strong>THE RISE</strong><small>NEW YORK · 1928</small></div>
    </section>}

    <nav className="tabs game-nav">{[['city','⌂','CITY'],['empire','♜','EMPIRE'],['market','＄','HOUSING'],['territory','⚑','TERRITORY'],['family','♟','FAMILY'],['wars','⚔','WARS'],['jobs','▤','JOBS'],['rankings','♛','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span>{label}</button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="player-island-hud">
          <div className="player-island-profile">
            <button type="button" className="player-island-identity profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile"><div className="player-island-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</div><div className="player-island-name"><b>{profile?.username||'PLAYER'}</b><small>DON</small><small className="player-family-name">{networkFamily?.name||profile?.family_name||'NO FAMILY'}</small></div></button>
            {isCityAdmin&&<button className={'admin-profile-control '+(adminEditing?'is-active':'')} onClick={()=>adminEditing?setAdminEditing(false):setCityEditor({mode:'instructions'})}><span>⚙</span>{adminEditing?'EXIT ADMIN MODE':'CITY ADMIN CONTROL'}</button>}
          </div>
          <div className="player-island-assets"><span>CASH <b>$ {cash.toLocaleString('en-US')}</b></span><span>RESPECT <b>{respect.toLocaleString('en-US')}</b></span><span>POWER <b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><span>INCOME <b>$ {incomePerHour.toLocaleString('en-US')}/H</b></span></div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">RESIDENTIAL PROPERTY MARKET</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>APARTMENTS</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>UNIT {String(unit.unit_number).padStart(2,'0')}</b><small>FLOOR {unit.floor_number} · APT {unit.unit_in_floor}</small></div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{unit.property_use!=='commercial'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}{unit.property_use==='commercial'&&<small className="commercial-use-tag">COMMERCIAL OFFICE</small>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
            </article>)}
          </div>}
          <div className="notice">{notice}</div>
        </> : selectedCityStructure ? <>
          <button className="residential-back-button" onClick={()=>{setSelectedCityStructure(null);setPropertyDetailsOpen(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">SHARED CITY FACILITY</p><h2>{selectedCityStructure.display_name}</h2><p className="muted">{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()} · LITTLE ITALY</p></div><span className="district-tag">CITY</span></div>
          <div className="detail-row"><span>FACILITY TYPE</span><b>{selectedCityStructure.building_type.replaceAll('_',' ').toUpperCase()}</b></div>
          <p className="land-description">{({city_hall:'The municipal administration center. Public city services and civic administration.',police:'Police station responsible for public safety and law enforcement.',hospital:'Emergency care and medical services for city residents.',park:'Public recreation and green space.',bank:'Financial services and secure deposits.',office:'Commercial and administrative offices.',factory:'Industrial production and city employment.',garage:'Vehicle storage and maintenance facility.',warehouse:'Logistics and storage facility.',nightclub:'Nightlife and entertainment venue.',jewelry:'Luxury jewelry and valuables district.',car_factory:'Automotive industry and vehicle services.',fashion_brand:'Fashion and retail headquarters.',safehouse:'A secure location for private operations.',tower:'A major city landmark.',apartment:'Residential apartment building.',residential:'Residential housing.'})[selectedCityStructure.building_type]||'A shared public facility in Little Italy.'}</p>
          {['bank','jewelry','car_factory','fashion_brand','nightclub','garage','warehouse','factory','office'].includes(selectedCityStructure.building_type)&&<button className="gold-button" onClick={()=>visitCityBuilding(selectedCityStructure)}>ENTER BUILDING ↗</button>}
          <div className="notice">This facility is part of the shared city and is visible to every player.</div>
        </> : plot ? <><div className="property-title"><div><p className="eyebrow">DISTRICT EXPANSION</p><h2>Vacant Land</h2><p className="muted">Little Italy · Plot #{plot.id}</p></div><span className="district-tag">{plot.owned ? 'OWNED' : 'FOR SALE'}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE LAND"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>{!plot.owned ? <><p className="land-description">Residential property sales are currently limited to apartments in designated residential buildings. This plot is not available for purchase yet.</p><span className="district-tag">RESIDENTIAL UNITS ONLY</span></> : <><p className="land-description">Only residential apartments are available for purchase at this stage. Other property types will unlock in later game stages.</p></>}<div className="notice">{notice}</div></> : active ? <><div className="property-title"><div><p className="eyebrow">PROPERTY MANAGEMENT</p><h2>{active.name}</h2><p className="muted">{active.type} · Little Italy</p></div><span className="district-tag">LVL {active.level}</span></div><button className="property-manage-toggle" onClick={()=>setPropertyDetailsOpen(v=>!v)}>{propertyDetailsOpen?"CLOSE DETAILS":"MANAGE PROPERTY"} <span>{propertyDetailsOpen?"×":"↗"}</span></button>
        <div className="level-row"><span>BUILDING LEVEL</span><strong>LVL {active?.level}</strong></div><div className="level-track"><i style={{width:Math.min(100,active?.level*20)+'%'}}/></div>
        <div className="detail-row"><span>Upgrade cost</span><b>$ {cost.toLocaleString('en-US')}</b></div><div className="detail-row"><span>Daily influence</span><b>+{active?.level*10}</b></div>
        <button className="gold-button" onClick={upgrade}>UPGRADE PROPERTY <span>↗</span></button>
        <button className="interior-entry-button" onClick={()=>{setInsideBuilding(active);setInteriorRoom("main");}}>ENTER PROPERTY <span>⌂</span></button>
        <div className="notice">{notice}</div>
      </> : <></>}</aside>
    </section>}
    {tab === 'city' && insideBuilding && <div className="interior-overlay">
      <div className="interior-topline"><div><p className="eyebrow">PRIVATE PROPERTY · LITTLE ITALY</p><h2>{insideBuilding.name}</h2><span>{interiorProfile.subtitle} · LEVEL {insideBuilding.level||1} · FAMILY CONTROLLED</span></div><button onClick={()=>setInsideBuilding(null)}>← BACK TO CITY</button></div>
      <div className="interior-scene">
        <div className="interior-art-wrap">
          <div className="interior-wall">
            <span className="wall-sign">{interiorProfile.sign}</span><span className="wall-lamp">✦</span><span className="wall-lamp second">✦</span>
            <span className="interior-wall-label">{activeInteriorRoom.title.toUpperCase()}</span>
          </div>
          <div className={'interior-art '+(insideBuilding.marketId==='bank'?'bank':insideBuilding.marketId==='jewelry'?'jewelry':insideBuilding.marketId==='car-dealer'?'motor':insideBuilding.marketId==='fashion'?'fashion':insideBuilding.name==='Garage'?'garage':insideBuilding.name==='Nightclub'?'club':insideBuilding.name==='Warehouse'?'warehouse':insideBuilding.name==='Safehouse'?'safehouse':insideBuilding.type==='HQ'?'hq':'business')+(insideBuilding.cityType?' citytype-'+insideBuilding.cityType:'')+' room-'+interiorRoom}>
            <div className="interior-art-window"><i/><i/><i/></div>
            <div className="interior-art-wall-clock">◷</div>
            <div className="interior-art-sign">{interiorProfile.sign}<small>{insideBuilding.name.toUpperCase()}</small></div>
            <div className="interior-art-object"><i/><b/><span/></div>
            <div className="interior-art-furniture"><i/><b/><span/></div>
            <div className="interior-art-floor-lines"/>
            <div className="interior-art-light"/>
            <div className="interior-art-npc npc-one"><i/><b/><span/><em/></div>
            <div className="interior-art-npc npc-two"><i/><b/><span/><em/></div>
            <div className="interior-art-caption"><span>ROOM {String(interiorProfile.rooms.findIndex(r=>r.id===interiorRoom)+1).padStart(2,'0')}</span><b>{activeInteriorRoom.title}</b><small>{activeInteriorRoom.desc}</small></div>
          </div>
          <div className="interior-art-controls"><span>EXPLORE PROPERTY</span><b>{interiorProfile.rooms.length} AREAS</b></div>
        </div>
        <div className="interior-floor">
          <div className="interior-room-grid">{interiorProfile.rooms.map((room,index)=><button key={room.id} className={'interior-room '+(interiorRoom===room.id?'selected':'')} onClick={()=>setInteriorRoom(room.id)}><span>{room.icon}</span><b>{room.label}</b><small>{room.desc}</small><em>0{index+1}</em></button>)}</div>
          <div className="interior-detail"><p className="eyebrow">CURRENT ROOM · {insideBuilding.type}</p><h3>{activeInteriorRoom.title}</h3><p>{activeInteriorRoom.detail}</p>{(insideBuilding.marketId==='bank'||insideBuilding.cityType==='bank'||insideBuilding.building_type==='bank')&&<section className="bank-inflation-panel"><p className="eyebrow">CITY ECONOMY REPORT</p><h3>MONTHLY INFLATION</h3><strong className="bank-inflation-rate">{Number(inflationSettings?.mode==='disabled'?0:inflationSettings?.monthly_rate||0).toFixed(2)}%</strong><span className="bank-inflation-source">{inflationSettings?.mode==='manual'?'MANUAL RATE':inflationSettings?.mode==='automatic'?'AUTOMATIC RATE':'INFLATION DISABLED · FIXED ECONOMY'}</span><div className="bank-inflation-chart">{inflationHistory.length?inflationHistory.map(item=><div className="bank-inflation-column" key={item.period_start}><div className="bank-inflation-bar-wrap"><i style={{height:Math.max(5,Math.min(100,(Number(item.monthly_rate)/Math.max(1,...inflationHistory.map(x=>Number(x.monthly_rate))))*100))+'%'}}/></div><b>{Number(item.monthly_rate).toFixed(1)}%</b><small>{new Date(item.period_start+'T00:00:00').toLocaleDateString('en-US',{month:'short',year:'2-digit'})}</small></div>):<p className="bank-inflation-empty">No inflation history recorded yet.</p>}</div></section>}<div className="interior-building-stat"><span>PROPERTY LEVEL</span><b>LVL {insideBuilding.level||1}</b></div><div className="interior-building-stat"><span>HOURLY CONTRIBUTION</span><b>$ {incomeRateFor(insideBuilding).toLocaleString('en-US')} / H</b></div><strong>$ {cash.toLocaleString('en-US')} <small>FAMILY CASH</small></strong><button onClick={()=>{setInsideBuilding(null);setTab(activeInteriorRoom.tab);}}>{activeInteriorRoom.action} ↗</button></div>
        </div>
      </div>
    </div>}
    {tab === 'family' && <section className="simple-panel">
      <p className="eyebrow">THE INNER CIRCLE · ONLINE NETWORK</p><h2>Your Family</h2><p className="muted">Connect with real players across the city.</p>
      {networkFamily&&criminalOrgStatus?.criminal_family_access&&<section className="criminal-family-control"><div className="online-war-heading"><div><span className="eyebrow">UNDERWORLD ORGANIZATION</span><h3>Criminal Family</h3></div><span>♛</span></div><p className="muted">Choose one primary specialty for your family. Members can pursue their own roles while sharing the family’s criminal identity.</p><div className="detail-row"><span>FAMILY SPECIALTY</span><b>{({theft:'THEFT',weapons:'WEAPONS TRADE',drugs:'DRUG TRADE'}[networkFamily.criminal_specialty]||'NOT SET')}</b></div>{networkFamily.myRole==='leader'&&<div className="family-create-row"><select value={familySpecialtyDraft} onChange={e=>setFamilySpecialtyDraft(e.target.value)}><option value="theft">Theft & Robbery</option><option value="weapons">Weapons Trade</option><option value="drugs">Drug Trade</option></select><button className="gold-button" disabled={criminalOrgBusy} onClick={saveFamilySpecialty}>SAVE SPECIALTY</button></div>}<div className="detail-row"><span>GANGSTER CREW</span><b>{networkFamily.is_gangster_crew?'FORMED':'NOT FORMED'} · {networkMembers.length}/5 MINIMUM</b></div>{!networkFamily.is_gangster_crew&&networkFamily.myRole==='leader'&&<button className="gold-button" disabled={criminalOrgBusy||networkMembers.length<5||!networkFamily.criminal_specialty} onClick={formGangsterCrew}>FORM GANGSTER CREW · 5 MEMBERS</button>}<div className="detail-row"><span>CRIMINAL LEVEL</span><b>LVL {criminalOrgStatus?.criminal_level||1} / 20 · {criminalOrgStatus?.criminal_xp||0} XP</b></div><div className="detail-row"><span>GODFATHER REQUIREMENTS</span><b>{criminalOrgStatus?.godfather_eligible?'ELIGIBLE':'NOT YET ELIGIBLE'}</b></div><small className="family-network-note">Godfather: criminal level 20, $1,000,000 personal balance and at least 20 family members.</small>{criminalOrgStatus?.godfather_eligible&&<button className="gold-button" disabled={criminalOrgBusy} onClick={claimGodfather}>CLAIM GODFATHER TITLE</button>}</section>}
      <div className="online-family-panel">
      {networkFamily ? <><div className="online-family-heading"><div><span className="eyebrow">YOUR ONLINE FAMILY</span><h3>{networkFamily.name}</h3><small>{networkMembers.length} MEMBERS · {networkFamily.myRole.toUpperCase()}</small></div><span className="online-family-crest">MF</span></div>
      <div className="online-family-roster">{networkMembers.map(m=><div className="online-family-member" key={m.user_id}><span>{m.role==='leader'?'♛':'♟'}</span><b>{m.username}</b><small>{m.role.toUpperCase()}</small>{networkFamily.myRole==='leader'&&m.role!=='leader'&&<div className="online-family-actions"><button onClick={()=>manageOnlineMember(m.user_id,'transfer')}>MAKE LEADER</button><button onClick={()=>manageOnlineMember(m.user_id,'kick')}>REMOVE</button></div>}</div>)}</div>
      {networkFamily.myRole==='member'&&<button className="train-member-button" onClick={leaveOnlineFamily}>LEAVE FAMILY</button>}
      {networkFamily.myRole==='leader'&&<p className="family-network-note">As leader, you can transfer leadership or remove a member. These actions are verified securely by the server.</p>}</>
      : <><span className="eyebrow">START YOUR ORGANISATION</span><h3>No online family yet</h3>
      <div className="family-create-row"><input value={familyQuery} maxLength={32} placeholder="Enter a unique family name" onChange={e=>setFamilyQuery(e.target.value)}/><button className="gold-button" onClick={createOnlineFamily}>CREATE FAMILY</button></div>
      <p className="family-network-note">Or join an existing family. Each player can belong to one online family.</p>
      <div className="family-directory">{familyDirectory.filter(f=>f.name.toLowerCase().includes(familyQuery.trim().toLowerCase())).map(f=><div className="family-directory-row" key={f.id}><div><b>{f.name}</b><small>{new Date(f.created_at).toLocaleDateString()}</small></div><button onClick={()=>joinOnlineFamily(f.id)}>JOIN ↗</button></div>)}{familyDirectory.length===0&&<p className="muted">No families found yet. Create the first one.</p>}</div></>}
      <p className="family-network-notice">{familyNotice}</p></div>
      <div className="online-war-room">
        <div className="online-war-heading"><div><span className="eyebrow">LIVE PLAYER CONFLICT</span><h3>Family War Room</h3></div><span>⚔</span></div>
        {networkFamily?.myRole==='leader'&&<div className="online-war-challenge"><p>DECLARE WAR ON ANOTHER FAMILY</p>{familyDirectory.filter(f=>f.id!==networkFamily.id).map(f=><div className="family-directory-row" key={f.id}><b>{f.name}</b><button onClick={()=>challengeOnlineFamily(f.id)}>CHALLENGE ⚔</button></div>)}{familyDirectory.length<=1&&<small>Another family must register before you can challenge it.</small>}</div>}
        {!networkFamily&&<p className="family-network-note">Join or create an online family to participate in player wars.</p>}
        <div className="online-war-list">{familyBattles.filter(b=>networkFamily&&(b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id)).map(b=>{const challenger=familyDirectory.find(f=>f.id===b.challenger_family_id)?.name||'UNKNOWN FAMILY';const defender=familyDirectory.find(f=>f.id===b.defender_family_id)?.name||'UNKNOWN FAMILY';const incoming=b.defender_family_id===networkFamily.id&&b.status==='pending';const outgoing=b.challenger_family_id===networkFamily.id&&b.status==='pending';const winner=familyDirectory.find(f=>f.id===b.winner_family_id)?.name;return <article className="online-war-card" key={b.id}><div><b>{challenger} <span>VS</span> {defender}</b><small>{new Date(b.created_at).toLocaleString()}</small></div><strong className={'online-war-status '+b.status}>{b.status==='completed'?'COMPLETED':b.status==='declined'?'DECLINED':incoming?'INCOMING CHALLENGE':outgoing?'AWAITING RESPONSE':'PENDING'}</strong>{b.status==='completed'&&<p>Winner: <b>{winner||'UNKNOWN'}</b> · {b.challenger_power} : {b.defender_power} power</p>}{incoming&&networkFamily.myRole==='leader'&&<div className="online-war-actions"><button onClick={()=>respondOnlineBattle(b.id,true)}>ACCEPT WAR</button><button onClick={()=>respondOnlineBattle(b.id,false)}>DECLINE</button></div>}</article>;})}{networkFamily&&familyBattles.filter(b=>b.challenger_family_id===networkFamily.id||b.defender_family_id===networkFamily.id).length===0&&<p className="family-network-note">No family wars yet. Challenge a rival to begin.</p>}</div>
      </div>
      <div className="family-summary"><strong>{familyMembers.length} / 5</strong><span>CREW MEMBERS</span><strong>{familyMembers.filter(m=>m.role==='Driver').length}</strong><span>DRIVERS</span><strong>{familyMembers.filter(m=>m.role==='Enforcer').length}</strong><span>ENFORCERS</span><strong>{familyMembers.filter(m=>m.role==='Accountant').length}</strong><span>ACCOUNTANTS</span></div>
      <h3 className="family-section-title">RECRUIT NEW MEMBERS</h3><div className="recruit-grid">{recruitmentOptions.map(option=><article className="recruit-card" key={option.role}><div className="recruit-icon">{option.icon}</div><span className="job-type">{option.role.toUpperCase()}</span><h3>{option.title}</h3><p className="muted">{option.description}</p><b className="recruit-perk">{option.perk}</b><button className="gold-button" disabled={familyMembers.length>=5||cash<option.cost} onClick={()=>recruitMember(option)}>{familyMembers.length>=5?'CREW FULL':cash<option.cost?'NOT ENOUGH CASH':`RECRUIT · ${option.cost.toLocaleString('en-US')}`}</button></article>)}</div>
      <h3 className="family-section-title">YOUR CREW</h3>{familyMembers.length===0?<div className="empty-crew">You are on your own for now. Earn money before recruiting your first specialist.</div>:<div className="crew-list">{familyMembers.map(member=><div className="crew-member" key={member.id}><span>{member.icon}</span><div className="crew-member-info"><b>{member.name}</b><small>{member.role} · LEVEL {member.level||1}</small></div><button className="train-member-button" disabled={cash<1500*(member.level||1)} onClick={()=>trainMember(member.id)}>TRAIN · $ {(1500*(member.level||1)).toLocaleString('en-US')}</button></div>)}</div>}<div className="notice">{notice}</div>
    </section>}
    {tab === 'wars' && <section className="simple-panel battle-panel">
      <p className="eyebrow">FAMILY WAR ROOM</p><h2>Rival Families</h2>
      <p className="muted">Pick up to three specialists for a strike team. Their roles and training levels determine your combat power.</p>
      <div className="battle-team-head"><div><span>STRIKE TEAM</span><strong>{selectedBattleMembers.length} / 3 SELECTED</strong></div><b>{selectedPower} PWR</b></div>
      {familyMembers.length===0?<div className="empty-crew">Recruit family specialists before entering a family battle.</div>:<div className="battle-roster">{familyMembers.map(m=><button key={m.id} className={'battle-member '+(selectedBattleMembers.includes(m.id)?'chosen':'')} onClick={()=>toggleBattleMember(m.id)} disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||(!selectedBattleMembers.includes(m.id)&&selectedBattleMembers.length>=3)}><span className="battle-member-icon">{m.icon}</span><span><b>{m.name}</b><small>{m.role} · LVL {m.level||1}</small></span><strong>{combatPower(m)} PWR</strong><i>{selectedBattleMembers.includes(m.id)?'✓':'+'}</i></button>)}</div>}
      {activeFamilyBattle&&<div className="family-battle-active"><div className="job-progress-label"><span>FAMILY OPERATION · {activeFamilyBattle.opponentName}</span><strong>{Math.max(0,Math.ceil((activeFamilyBattle.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:Math.min(100,Math.max(0,((jobNow-activeFamilyBattle.startedAt)/(activeFamilyBattle.endsAt-activeFamilyBattle.startedAt))*100))+'%'}}/></div><p>{activeFamilyBattle.teamNames.join(' · ')} vs {activeFamilyBattle.opponentName}</p><button className="gold-button" disabled={jobNow<activeFamilyBattle.endsAt} onClick={claimFamilyBattle}>{jobNow<activeFamilyBattle.endsAt?'OPERATION IN PROGRESS…':'REVEAL BATTLE RESULT ↗'}</button></div>}
      <h3 className="family-section-title">CHALLENGE A RIVAL</h3><div className="battle-opponents">{battleOpponents.map(o=><article className="battle-opponent" key={o.id}><div className="battle-opponent-top"><span className="job-type">RIVAL FAMILY</span><b>{o.power} PWR</b></div><h3>{o.name}</h3><p className="muted">Territory: {o.district}</p><div className="detail-row"><span>Required Respect</span><b>{o.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {o.cost.toLocaleString('en-US')}</b></div><div className="battle-reward">VICTORY REWARD <strong>$ {o.reward.toLocaleString('en-US')} + {o.respectReward} RESPECT</strong></div><button className="gold-button" disabled={Boolean(activeFamilyBattle||activeJob||territoryOperation||pendingRaid)||!selectedBattleMembers.length||respect<o.requiredRespect||cash<o.cost} onClick={()=>launchFamilyBattle(o)}>{activeFamilyBattle||activeJob||territoryOperation||pendingRaid?'CREW BUSY':!selectedBattleMembers.length?'SELECT A STRIKE TEAM':respect<o.requiredRespect?'NEED MORE RESPECT':cash<o.cost?'NOT ENOUGH CASH':'START FAMILY BATTLE ↗'}</button></article>)}</div>
      {battleHistory.length>0&&<><h3 className="family-section-title">RECENT BATTLES</h3><div className="battle-history">{battleHistory.map(b=><div key={b.id}><span>{b.won?'VICTORY':'DEFEAT'}</span><b>{b.opponent}</b><small>{b.power} vs {b.enemyPower} PWR</small></div>)}</div></>}
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'jobs' && <section className="simple-panel jobs-career-panel"><p className="eyebrow">CAREER OFFICE · EMPLOYMENT & UNDERWORLD</p><div className="job-subnav"><button className={jobSubTab==='career'?'active':''} onClick={()=>setJobSubTab('career')}>CAREER</button>{career&&<button className={jobSubTab==='specialty'?'active':''} onClick={()=>{setJobSubTab('specialty');loadSpecialtyTasks();}}>JOB SPECIALTY</button>}</div>{jobSubTab==='career'&&<><h2>Choose Your Career</h2><p className="muted">Your career defines your legal status, salary, secondary work and access to criminal operations. Select a career to read its terms before confirming.</p>
      <div className="career-current"><span>CURRENT CAREER</span><strong>{career?careerOptions.find(x=>x.id===career.id)?.title||'UNASSIGNED':'NOT SELECTED'}</strong><small>{secondaryCareer==='property'?'SECONDARY · RESIDENTIAL PROPERTY TRADER':career?.id==='criminal'?'UNDERWORLD PATH · RANK '+(career.rank||1):career?.id==='police'?'GOVERNMENT SERVICE':'CAREER STATUS'}</small></div>
      <div className="career-options">{careerOptions.map(option=><button type="button" key={option.id} className={'career-option '+(careerPreview===option.id?'selected':'')} onClick={()=>setCareerPreview(option.id)}><span className="career-option-icon">{option.icon}</span><span><b>{option.title}</b><small>{option.salary?`FIXED PAY · ${option.salary.toLocaleString('en-US')} / HOUR`:'NO FIXED SALARY · CRIME PROFITS'}</small></span><i>{careerPreview===option.id?'✓':'›'}</i></button>)}</div>
      {careerPreview&&(()=>{const option=careerOptions.find(x=>x.id===careerPreview);return <div className="career-preview"><p className="eyebrow">CAREER DETAILS</p><h3>{option.title}</h3><p>{option.description}</p><div className="career-terms"><span>PAY <b>{option.salary?`${option.salary}/HOUR`:'VARIABLE'}</b></span><span>SECOND JOB <b>{option.sideJobs.length?'AVAILABLE':'NOT AVAILABLE'}</b></span><span>STATUS <b>{option.id==='criminal'?'UNDERWORLD':'LEGAL'}</b></span></div>{option.id==='bank'&&<button className={'secondary-career-toggle '+(secondaryCareer==='property'?'active':'')} onClick={()=>setSecondaryCareer(v=>v==='property'?null:'property')}>{secondaryCareer==='property'?'✓ PROPERTY TRADING ENABLED':'+ ADD PROPERTY TRADING AS SECOND JOB'}</button>}{criminalRecord&&option.id!=='criminal'&&<p className="job-lock-reason">A criminal record blocks government employment.</p>}<button className="gold-button career-confirm" disabled={Boolean(activeJob)||Date.now()<jailUntil||(criminalRecord&&option.id!=='criminal')} onClick={confirmCareer}>{career?.id===option.id?'CONFIRM CAREER SETTINGS':'CONFIRM '+option.title.toUpperCase()}</button></div>;})()}
      {jailUntil>Date.now()&&<div className="jail-alert"><b>IN CUSTODY</b><span>Release in {Math.ceil((jailUntil-Date.now())/3600000)} hours. Career actions are suspended.</span></div>}
      {career&&<><h3 className="family-section-title">CRIMINAL OPERATIONS</h3><p className="muted">Police detection risk is fixed for each operation. Each completed attempt starts its own cooldown. Arrests increase future fines and prison time.</p><div className="crime-level-panel"><b>CRIMINAL PROGRESSION · LEVEL {criminalOrgStatus?.criminal_level||1}/20</b><span>{criminalOrgStatus?.criminal_xp||0} XP · Level 20 is a long-term achievement.</span></div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.id==='criminal'?(career.rank||1)>=crime.rank:crime.rank===1&&career.id!=='police')&&(!crime.familySpecialty||(networkFamily&&networkFamily.criminal_specialty===crime.familySpecialty));const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());const activeCrime=activeJob?.crimeType===crime.id;return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">{crime.familySpecialty?`REQUIRES A ${crime.familySpecialty.toUpperCase()} FAMILY`:'UNLOCK THE PREVIOUS STAGE'}</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Boolean(territoryOperation)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)||Date.now()<jailUntil||(Boolean(crime.familySpecialty)&&economyMode!=='wallet')} onClick={()=>startCrime(crime)}>{activeCrime?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':crime.familySpecialty&&economyMode!=='wallet'?'SECURE ECONOMY REQUIRED':'START OPERATION ↗'}</button></article>})}</div></>}
      {career?.id==='criminal'&&<div className="career-warning">CRIMINAL PATH: municipal, bank and police employment are unavailable after entering the underworld.</div>}
      {career&&career.id==='criminal'&&<><p className="eyebrow">{storyObjective.chapter}</p><h2>{storyObjective.title}</h2><p className="muted">{storyObjective.detail}</p><div className="story-objective"><b>STORY PROGRESS · {storyObjective.progress}%</b><span>{storyObjective.status}</span><div className="story-progress"><i style={{width: storyObjective.progress + '%'}} /></div></div><h3 className="family-section-title">AVAILABLE JOBS</h3><p className="muted">Choose a job, send your crew, then collect the reward when they return.</p>{activeJob&&<MissionScene job={availableJobs.find(j=>j.id===activeJob.id)} activeJob={activeJob} jobNow={jobNow}/>}<div className="jobs-grid">{availableJobs.map(job => { const isActive = activeJob?.id === job.id; const busy = Boolean(activeJob || territoryOperation || activeFamilyBattle || pendingRaid); const lockReason = jobLock(job); const locked = Boolean(lockReason); const progress = isActive ? Math.min(100, Math.max(0, ((jobNow - activeJob.startedAt) / (activeJob.endsAt - activeJob.startedAt)) * 100)) : 0; return <article className={'job-card '+(isActive ? 'active-job-card' : '')} key={job.id}><div className="job-card-copy"><span className="job-type">{job.difficulty} · {Math.round(job.duration/1000)} SEC</span><h3>{job.title}</h3><p className="muted">{job.description}</p><b>Reward: ${job.cashReward.toLocaleString('en-US')} + {job.respectReward} Respect</b>{locked && <small className="job-lock-reason">🔒 {lockReason}</small>}{isActive && <div className="job-progress-wrap"><div className="job-progress-label"><span>{jobNow >= activeJob.endsAt ? 'CREW RETURNED' : 'CREW IN THE FIELD'}</span><strong>{Math.max(0, Math.ceil((activeJob.endsAt - jobNow) / 1000))}s</strong></div><div className="job-progress"><i style={{width: progress + '%'}} /></div></div>}</div>{isActive ? <button className="gold-button" onClick={claimJob} disabled={jobNow < activeJob.endsAt}>{jobNow < activeJob.endsAt ? 'JOB IN PROGRESS…' : 'CLAIM REWARD ↗'}</button> : <button className="gold-button" onClick={() => startJob(job)} disabled={busy || locked}>{locked ? 'LOCKED' : busy ? 'CREW BUSY' : 'SEND CREW ↗'}</button>}</article>; })}</div>{activeJob && <p className="job-footnote">Your crew is busy. This mission is saved automatically if you leave the game.</p>}</>}
      {!career&&<div className="empty-crew">Choose and confirm a career above to unlock work and criminal operations.</div>}
      </>}
      {jobSubTab==='specialty'&&career&&<div className="job-specialty-view"><p className="eyebrow">{careerOptions.find(x=>x.id===career.id)?.title||'CAREER'} · SPECIAL DUTIES</p><h2>{career.id==='police'?'Police Dispatch':career.id==='bank'?'Bank Operations':career.id==='municipal'?'Municipal Services':'Underworld Contracts'}</h2><p className="muted">Complete career-specific assignments for additional rewards on top of your regular career income.</p>
        {career.id==='police'&&<><div className="specialty-status">LIVE DISPATCH · {policeAlerts.length} OPEN ALERT{policeAlerts.length===1?'':'S'}</div>{claimedSpecialtyTask?.task_type==='theft'&&<article className="specialty-task-card police-task"><span className="eyebrow">CALL ACCEPTED</span><h3>{claimedSpecialtyTask.title}</h3><p>{claimedSpecialtyTask.description}</p><button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE ARREST · CLAIM BONUS</button></article>}{policeAlerts.length===0?<div className="empty-crew">No active theft reports. New calls appear here as soon as a robbery begins.</div>:<div className="specialty-task-list">{policeAlerts.map(task=><article className="specialty-task-card police-task" key={task.id}><div><span className="eyebrow">URGENT POLICE CALL</span><h3>{task.title}</h3><p>{task.description}</p><b>RESPONSE BONUS · ${Number(task.reward).toLocaleString('en-US')}</b></div><button className="gold-button" disabled={specialtyBusy||Boolean(claimedSpecialtyTask)} onClick={()=>acceptSpecialtyTask(task)}>ACCEPT CALL</button></article>)}</div>}</>}
        {(career.id==='bank'||career.id==='municipal')&&<>{specialtyTask?<article className="specialty-task-card"><span className="eyebrow">ASSIGNED WORK ORDER</span><h3>{specialtyTask.title}</h3><p>{specialtyTask.description}</p><b>COMPLETION BONUS · ${Number(specialtyTask.reward).toLocaleString('en-US')}</b>{claimedSpecialtyTask?<button className="gold-button" disabled={specialtyBusy} onClick={finishSpecialtyTask}>COMPLETE TASK</button>:<button className="gold-button" disabled={specialtyBusy} onClick={()=>acceptSpecialtyTask(specialtyTask)}>ACCEPT TASK</button>}</article>:<button className="gold-button" disabled={specialtyBusy} onClick={loadSpecialtyTasks}>FIND AVAILABLE TASK</button>}</>}
        {career.id==='criminal'&&<><div className="career-warning">UNDERWORLD CONTRACTS · Progress from pickpocketing to home robbery, then bank heists. Each successful stage unlocks the next.</div><div className="crime-grid">{crimeOptions.map(crime=>{const eligible=(career.rank||1)>=crime.rank;const remaining=Math.max(0,(crimeCooldowns[crime.id]||0)-Date.now());return <article className="crime-card" key={crime.id}><div className="crime-card-head"><span>{crime.icon}</span><b>{crime.chance}% POLICE RISK</b></div><h3>{crime.title}</h3><p>{crime.description}</p><div className="detail-row"><span>Operation time</span><b>{Math.round(crime.duration/1000)} sec</b></div><div className="detail-row"><span>Cooldown</span><b>{Math.round(crime.cooldown/60000)} min</b></div><div className="detail-row"><span>Possible reward</span><b>$ {crime.reward.toLocaleString('en-US')}</b></div>{!eligible&&<small className="job-lock-reason">COMPLETE PREVIOUS STAGE</small>}{remaining>0&&<small className="job-lock-reason">AVAILABLE IN {Math.ceil(remaining/60000)} MIN</small>}<button className="gold-button" disabled={!eligible||remaining>0||Boolean(activeJob)||Date.now()<jailUntil} onClick={()=>startCrime(crime)}>{activeJob?.crimeType===crime.id?'OPERATION ACTIVE':!eligible?'LOCKED':remaining>0?'COOLDOWN':'START OPERATION ↗'}</button></article>})}</div></>}
      </div>}
    </section>}
    {tab === 'empire' && <section className="simple-panel empire-panel">
      <p className="eyebrow">YOUR HOLDINGS · LITTLE ITALY</p><h2>The Family Portfolio</h2>
      <p className="muted">Every property is an asset. Upgrade your holdings to increase their hourly income and strengthen your control of the district.</p>
      <div className="empire-overview">
        <article><span>TOTAL HOURLY INCOME</span><strong>$ {incomePerHour.toLocaleString('en-US')}</strong><small>Collected automatically while you are away</small></article>
        <article><span>PROPERTIES OWNED</span><strong>{buildings.length}</strong><small>{landPlots.filter(p=>p.owned||p.built).length} plots secured</small></article>
        <article><span>PORTFOLIO POWER</span><strong>{buildings.reduce((sum,b)=>sum+(b.level||1)*100,0).toLocaleString('en-US')}</strong><small>Combined property strength</small></article>
      </div>
      <h3 className="family-section-title">YOUR PROPERTIES</h3>
      <div className="portfolio-grid">{buildings.map(building => {
        const rate = incomeRateFor(building);
        const upgradeCost = (building.level || 1) * 2500;
        return <article className="portfolio-card" key={building.id}>
          <div className="portfolio-card-head"><span className="portfolio-icon">{building.icon}</span><span className="job-type">{building.type.toUpperCase()}</span></div>
          <h3>{building.name}</h3><p className="muted">LEVEL {building.level || 1} · LITTLE ITALY</p>
          <div className="portfolio-income"><span>HOURLY INCOME</span><b>$ {rate.toLocaleString('en-US')}<small> / hour</small></b></div>
          <div className="detail-row"><span>Next upgrade</span><b>$ {upgradeCost.toLocaleString('en-US')}</b></div>
          <button className="gold-button" disabled={cash < upgradeCost} onClick={()=>upgradeProperty(building.id)}>{cash < upgradeCost ? 'NOT ENOUGH CASH' : 'UPGRADE ASSET ↗'}</button>{building.type!=='HQ' && <button className="sell-asset-button" onClick={()=>sellProperty(building.id)}>SELL ASSET · $ {Math.max(500,Math.round((building.purchasePrice || ({Business:4500,Operations:4000,Security:3500,Storage:5000}[building.type] || 3000))*.55+Math.max(0,(building.level||1)-1)*1250)).toLocaleString('en-US')}</button>}
        </article>;
      })}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'market' && <section className="simple-panel market-panel">
      <p className="eyebrow">RESIDENTIAL REAL ESTATE</p><h2>Apartment Market</h2>
      <p className="muted">Buy individual apartments in shared residential buildings. Each unit can have only one owner; location and floor determine its value. Commercial properties are not available yet.</p>
      <div className="market-status"><span>AVAILABLE OWNED PLOT</span><strong>{freeOwnedPlot ? 'PLOT #'+freeOwnedPlot.id : 'NONE'}</strong><small>{freeOwnedPlot ? 'Ready for a new acquisition' : 'Secure an empty plot from the city map'}</small></div>
      <div className="market-grid residential-market-grid">{residentialBuildings.map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW UNITS & OWNERS ↗</button></article>)}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'territory' && <section className="simple-panel territory-panel">
      <p className="eyebrow">THE CITY IS DIVIDED</p><h2>Territory Wars</h2>
      <p className="muted">Rival families control the districts. Build your reputation, recruit a specialist and take their territory to earn permanent influence and hourly income.</p>
      {pendingRaid&&(()=>{const target=territories.find(t=>t.id===pendingRaid.territoryId);if(!target)return null;const remaining=Math.max(0,Math.ceil((pendingRaid.deadline-jobNow)/1000));return <div className="raid-alert"><div><span className="eyebrow">INCOMING RIVAL ATTACK</span><h3>{target.rival} is attacking {target.name}</h3><p>Your defense: <b>{target.localDefense||target.defense} PWR</b> · Enemy force: <b>{pendingRaid.enemyPower} PWR</b></p><strong className="raid-countdown">{remaining}s TO DEFEND</strong></div><button className="gold-button" onClick={defendTerritory}>DEFEND DISTRICT ↗</button></div>;})()}
      <div className="territory-overview"><article><span>DISTRICTS CONTROLLED</span><strong>{territories.filter(t=>t.controlled).length} / {territories.length}</strong></article><article><span>TERRITORY INCOME</span><strong>$ {territoryIncomePerHour.toLocaleString('en-US')}<small> / hour</small></strong></article><article><span>YOUR FAMILY POWER</span><strong>{familyPower}</strong></article></div>
      <div className="territory-grid">{territories.map(t=>{const operation=territoryOperation?.territoryId===t.id;const progress=operation?Math.min(100,Math.max(0,((jobNow-territoryOperation.startedAt)/(territoryOperation.endsAt-territoryOperation.startedAt))*100)):0;const level=t.defenseLevel||1;const fortifyCost=level*3000;return <article className={'territory-card '+(t.controlled?'territory-owned':'')} key={t.id}><div className="territory-card-head"><span className="territory-emblem">{t.controlled?'⚑':'♜'}</span><span className="job-type">{t.controlled?'FAMILY CONTROL':operation?'OPERATION ACTIVE':'RIVAL CONTROL'}</span></div><h3>{t.name}</h3><p className="muted">Rival family: <b>{t.rival}</b></p><div className="territory-meter"><span>{t.controlled?'YOUR DISTRICT DEFENSE':'RIVAL DEFENSE'}</span><strong>{t.controlled?(t.localDefense||25)+' PWR':t.defense+' PWR'}</strong></div>{t.controlled?<><div className="detail-row"><span>Fortification level</span><b>LVL {level}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div><button className="gold-button" disabled={cash<fortifyCost||Boolean(territoryOperation)||Boolean(activeJob)||Boolean(activeFamilyBattle)||Boolean(pendingRaid)} onClick={()=>fortifyTerritory(t.id)}>REINFORCE · $ {fortifyCost.toLocaleString('en-US')} (+25 DEF)</button></>:<><div className="detail-row"><span>Required respect</span><b>{t.requiredRespect}</b></div><div className="detail-row"><span>Operation cost</span><b>$ {t.cost.toLocaleString('en-US')}</b></div><div className="territory-reward"><span>PERMANENT HOURLY INCOME</span><b>$ {t.income.toLocaleString('en-US')} / H</b></div>{operation&&<div className="territory-operation"><div className="job-progress-label"><span>{jobNow>=territoryOperation.endsAt?'CREW RETURNED':'TAKING THE DISTRICT'}</span><strong>{Math.max(0,Math.ceil((territoryOperation.endsAt-jobNow)/1000))}s</strong></div><div className="job-progress"><i style={{width:progress+'%'}} /></div></div>}<button className="gold-button" disabled={operation?jobNow<territoryOperation.endsAt:Boolean(territoryOperation||activeJob)||respect<t.requiredRespect||cash<t.cost||familyMembers.length<1||familyPower<t.defense} onClick={()=>operation?claimTerritory():challengeTerritory(t.id)}>{operation?(jobNow<territoryOperation.endsAt?'CREW IN THE FIELD…':'CLAIM DISTRICT ↗'):territoryOperation||activeJob?'CREW BUSY':respect<t.requiredRespect?'NEED MORE RESPECT':familyMembers.length<1?'NEED A FAMILY CREW':cash<t.cost?'NOT ENOUGH CASH':familyPower<t.defense?'OUTPOWERED BY RIVALS':'LAUNCH TERRITORY ATTACK ↗'}</button></>}</article>})}</div>
      <div className="notice">{notice}</div>
    </section>}
    {tab === 'rankings' && <section className="simple-panel"><p className="eyebrow">WHO RULES THE CITY?</p><h2>Online Family Rankings</h2><p className="muted">Live standings for families registered in Nexora City, ranked by verified member count.</p>{familyRankings.length ? familyRankings.map((family,index)=><div className={'rank-row '+(networkFamily?.id===family.id?'you':'')} key={family.id}><b>{String(index+1).padStart(2,'0')}</b><span>{family.name}<small className="rank-leader">LEADER · {family.leader}</small></span><strong>{family.members} MEMBERS</strong></div>) : <div className="empty-crew">No online families have registered yet. Create one in the FAMILY section to enter the rankings.</div>}</section>}
    {cityEditor && isCityAdmin && <div className="city-admin-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCityEditor(null);}}>
      <section className="city-admin-panel">
        <div className="city-admin-head"><div><p className="eyebrow">ROOT ADMINISTRATION</p><h2>CITY STRUCTURE CONTROL</h2></div><button onClick={()=>setCityEditor(null)} aria-label="Close">×</button></div>
        {cityEditor.mode==="instructions" ? <>
          <section className="inflation-admin-card">
            <div className="inflation-admin-heading"><div><p className="eyebrow">CITY ECONOMY</p><h3>ECONOMY & INFLATION</h3></div><span className={'inflation-status '+(inflationSettings?.mode||'disabled')}>{(inflationSettings?.mode||'disabled').toUpperCase()}</span></div>
            <p className="muted">Manage the monthly city-wide inflation rate. Changes are validated and saved by the server.</p>
            <div className="inflation-mode-grid">
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='manual'?'active':'')} disabled={inflationBusy} onClick={()=>setInflationMessage('Enter a monthly rate below, review it, then confirm Manual mode.')}><b>MANUAL</b><small>Admin-set monthly rate</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='automatic'?'active':'')} disabled={inflationBusy||!inflationSettings?.wallet_ledger_authoritative||!inflationSettings?.automatic_config||Object.keys(inflationSettings?.automatic_config||{}).length!==11} onClick={()=>saveInflationMode('automatic')} title="Requires all automatic calculation settings"><b>AUTOMATIC</b><small>Server-calculated · monthly</small></button>
              <button type="button" className={'inflation-mode '+(inflationSettings?.mode==='disabled'?'active':'')} disabled={inflationBusy||inflationSettings?.mode==='disabled'} onClick={()=>saveInflationMode('disabled')}><b>DISABLED / FIXED</b><small>Pause inflation; gameplay continues</small></button>
            </div>
            <div className="inflation-current-rate"><span>CONFIRMED MONTHLY RATE</span><strong>{Number(inflationSettings?.monthly_rate||0).toFixed(2)}%</strong></div>
            <label className="inflation-rate-label" htmlFor="inflation-monthly-rate">MANUAL MONTHLY INFLATION (%)</label>
            <div className="inflation-rate-entry"><input id="inflation-monthly-rate" type="number" min="0" step="0.01" value={inflationRateDraft} onChange={e=>setInflationRateDraft(e.target.value)} placeholder="e.g. 2.5" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||inflationRateDraft.trim()===''} onClick={()=>saveInflationMode('manual')}>{inflationBusy?'SAVING…':'PREVIEW & CONFIRM'}</button></div>
            <p className="inflation-preview">Preview: {inflationRateDraft.trim()!==''&&Number.isFinite(Number(inflationRateDraft))?Number(inflationRateDraft).toFixed(2)+'% monthly':'Enter a rate to preview it.'} Existing player balances are never adjusted directly.</p>
            {inflationMessage&&<p className="inflation-feedback" role="status">{inflationMessage}</p>}
            <div className="inflation-auto-config">
              <h4>AUTOMATIC ENGINE RULES</h4>
              {!inflationSettings?.wallet_ledger_authoritative&&<p className="inflation-feedback">LOCKED: the game still has client-side cash flows. Automatic mode will unlock only after every income and expense is moved to the secure server wallet ledger.</p>}
              <p className="inflation-preview">Set formula weights, rate limits and minimum data coverage. No assumed defaults are pre-filled. The engine requires real wallet transactions and traded-price records before applying a rate.</p>
              <div className="inflation-config-grid">{inflationConfigFields.map(([key,label])=><label key={key}>{label}<input type="number" step="any" value={inflationConfigDraft[key]??''} onChange={e=>setInflationConfigDraft(v=>({...v,[key]:e.target.value}))} disabled={inflationBusy} placeholder="Required"/></label>)}</div>
              <button type="button" className="gold-button" disabled={inflationBusy||inflationConfigFields.some(([key])=>inflationConfigDraft[key]===undefined||String(inflationConfigDraft[key]).trim()==='')} onClick={saveInflationConfig}>{inflationBusy?'SAVING…':'SAVE AUTOMATIC RULES'}</button>
              {inflationSettings?.mode==='automatic'&&<p className="inflation-feedback">Automatic engine is enabled. Next scheduled run: {inflationSettings.next_calculation_at?new Date(inflationSettings.next_calculation_at).toLocaleString():'monthly schedule active'}. If data coverage is insufficient, the previous rate is retained.</p>}
            </div>
            <div className="inflation-auto-config">
              <h4>MUNICIPAL COMMERCIAL CONVERSION FEE</h4>
              <p className="inflation-preview">Set the fee charged when a player converts an owned residential unit into their one permitted commercial office. The fee is credited to the municipal treasury.</p>
              <div className="inflation-rate-entry"><input type="number" min="0" step="1" value={conversionFeeDraft} onChange={e=>setConversionFeeDraft(e.target.value)} placeholder="Fee in game cash" disabled={inflationBusy}/><button className="gold-button" disabled={inflationBusy||conversionFeeDraft.trim()===''} onClick={saveCommercialConversionFee}>{inflationBusy?'SAVING…':'SAVE CONVERSION FEE'}</button></div>
              {conversionFeeMessage&&<p className="inflation-feedback" role="status">{conversionFeeMessage}</p>}
            </div>
          </section>
          <p className="muted">Select a building on the island. Assign its official use here; the change is stored centrally and appears for every player.</p><div className="admin-city-summary"><b>{cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).length}</b><span>SHARED PUBLIC FACILITIES</span></div><button className="gold-button" onClick={()=>{setAdminEditing(true);setCityEditor(null);}}>START SELECTING ON THE MAP ↗</button></> : <>
          <p className="muted">MAP LOT · X {Math.round(cityEditor.x)} / Y {Math.round(cityEditor.y)}</p>
          <label>BUILDING CATEGORY</label>
          <select value={cityEditorType} onChange={e=>setCityEditorType(e.target.value)}>{cityBuildingTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
          <label>PUBLIC BUILDING NAME</label>
          <input value={cityEditorName} maxLength={48} onChange={e=>setCityEditorName(e.target.value)} placeholder="e.g. Central District Bank"/>
          <p className="admin-city-note">Only your administrator account can make this change. All signed-in players receive the same building type and name.</p>
          <button className="gold-button" disabled={cityEditorBusy} onClick={saveCityBuilding}>{cityEditorBusy?'PUBLISHING...':'CONFIRM & PUBLISH TO ALL PLAYERS'}</button>
          {cityEditor.record&&<button className="admin-remove-building" disabled={cityEditorBusy} onClick={removeCityBuilding}>REMOVE CITY ASSIGNMENT</button>}
        </>}
      </section>
    </div>}


    {profileOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setProfileOpen(false);}}>
      <section className="mf-profile-modal">
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · ACCOUNT</p><h2>PLAYER PROFILE</h2></div><button onClick={()=>setProfileOpen(false)} aria-label="Close profile">×</button></header>
        <div className="mf-modal-tabs mf-profile-tabs"><button className={profileTab==='profile'?'active':''} onClick={()=>setProfileTab('profile')}>ACCOUNT SETTINGS</button><button className={profileTab==='social'?'active':''} onClick={()=>setProfileTab('social')}>SOCIAL</button><button className={profileTab==='family'?'active':''} onClick={()=>setProfileTab('family')}>FAMILY</button></div>
        {profileTab==='profile'?<ProfilePanel profile={profile} session={session} cash={cash} buildings={buildings} ownedPropertyValue={ownedPropertyValue} usernameDraft={usernameDraft} setUsernameDraft={setUsernameDraft} saveUsername={saveUsername} profileBusy={profileBusy} profileMessage={profileMessage} setProfileMessage={setProfileMessage} language={language} languageDraft={languageDraft} onChangeLanguage={saveLanguage} languageBusy={languageBusy} />:profileTab==='social'?<div className="mf-social-content">
          <div className="mf-section-title">FRIENDS · {friends.length}</div>
          <div className="mf-search-row"><input value={friendSearch} onChange={e=>setFriendSearch(e.target.value)} placeholder="Search username (min 3 chars)"/><button onClick={searchPlayers}>SEARCH</button></div>
          {friendResults.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>{p.relation?(p.relation.status==='accepted'?'FRIENDS':'REQUEST PENDING'):<button onClick={()=>sendFriendRequest(p.id)}>ADD FRIEND</button>}</span></div>)}
          {friends.map(p=><div className="mf-list-row" key={p.id}><b>{p.username}</b><span>FRIEND</span></div>)}
          {!friends.length&&!friendResults.length&&<p className="mf-empty">No friends yet. Search for a player above.</p>}
          <div className="mf-section-title">FRIEND REQUESTS · {friendRequests.length}</div>
          {friendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span><button onClick={()=>answerFriendRequest(r.id,'accepted')}>ACCEPT</button><button className="muted-action" onClick={()=>answerFriendRequest(r.id,'rejected')}>DECLINE</button></span></div>)}
          {!friendRequests.length&&<p className="mf-empty">No incoming friend requests.</p>}
          <div className="mf-section-title">SENT REQUESTS · {sentFriendRequests.length}</div>
          {sentFriendRequests.map(r=><div className="mf-list-row" key={r.id}><b>{r.username}</b><span>WAITING FOR RESPONSE</span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>:<div className="mf-social-content">
          <div className="mf-section-title">FAMILY · {networkFamily?.name||'NO FAMILY'}</div>
          {networkFamily?<><div className="mf-list-row"><b>YOUR ROLE</b><span>{networkFamily.myRole?.toUpperCase()}</span></div><div className="mf-section-title">FAMILY MEMBERS · {networkMembers.length}</div>{networkMembers.map((member,index)=><div className="mf-list-row" key={member.user_id||member.id||index}><b>{member.username||member.profiles?.username||member.profile?.username||'PLAYER'}</b><span>{(member.role||'MEMBER').toUpperCase()}</span></div>)}</>:<>{familyDirectory.slice(0,20).map(f=><div className="mf-list-row" key={f.id}><b>{f.name}</b><button onClick={()=>requestFamilyJoin(f.id)}>REQUEST TO JOIN</button></div>)}{!familyDirectory.length&&<p className="mf-empty">No families available yet.</p>}</>}
          <div className="mf-section-title">MY FAMILY REQUESTS · {familyJoinRequests.filter(r=>r.requester_id===session.user.id).length}</div>
          {familyJoinRequests.filter(r=>r.requester_id===session.user.id).map(r=><div className="mf-list-row" key={r.id}><b>{r.familyName}</b><span>WAITING FOR RESPONSE</span></div>)}
          <div className="mf-section-title">FAMILY JOIN REQUESTS · {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').length}</div>
          {familyJoinRequests.filter(r=>networkFamily?.id===r.family_id&&networkFamily?.myRole==='leader').map(r=><div className="mf-list-row" key={r.id}><b>{r.requesterName}</b><span><button onClick={()=>answerFamilyRequest(r.id,true)}>ACCEPT</button><button className="muted-action" onClick={()=>answerFamilyRequest(r.id,false)}>DECLINE</button></span></div>)}
          {profileMessage&&<p className="mf-message">{profileMessage}</p>}
        </div>}
      </section>
    </div>}
    {career?.id==='police'&&policeAlerts.length>0&&<div className="mf-police-alerts" aria-live="polite">{policeAlerts.slice(0,2).map(task=><article className="mf-police-alert" key={task.id}><span>🚨 POLICE DISPATCH</span><b>{task.title}</b><button onClick={()=>respondToPoliceAlert(task)}>RESPOND · ${Number(task.reward).toLocaleString('en-US')}</button></article>)}</div>}
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}