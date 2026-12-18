import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';
import AuthGate, { ResetPassword } from './AuthGate';
import ThreeCityMap from './ThreeCityMap.jsx';

/* Three reusable, layered 2.5D deciduous tree models for the city SVG map.
   Variant 0: slim young tree; 1: medium rounded crown; 2: broad mature crown. */
function MapTree({x=0,y=0,variant=0,scale=1}) {
  const v=((variant%3)+3)%3;
  const crowns=[{w:12},{w:16},{w:21}];
  const p=crowns[v];
  const leaves=v===0
    ? [[-5,2,6,7],[-2,-5,7,9],[4,-9,6,8],[0,-14,5,7],[6,-3,6,7],[-6,-8,5,7]]
    : v===1
    ? [[-9,1,8,8],[0,2,9,9],[9,0,8,8],[-7,-8,9,9],[3,-10,10,10],[11,-8,7,8],[-1,-17,8,8],[-12,-14,6,7],[9,-18,7,8]]
    : [[-12,2,10,9],[0,4,12,10],[13,1,10,9],[-18,-7,8,9],[-7,-9,11,10],[7,-9,12,11],[19,-8,8,9],[-13,-19,10,10],[1,-21,12,11],[15,-19,10,10],[-2,-30,8,9]];
  return <g className={'map-tree-model map-tree-variant-'+v} transform={'translate('+x+' '+y+') scale('+scale+')'}>
    <ellipse cx="1" cy="5" rx={p.w*1.08} ry="4.2" fill="#152d1d" opacity=".27"/>
    <path d="M0 5Q-1 -5 -1 -16M0 -4L-7 -13M-1 -8L7 -17M0 -12L-3 -22M0 -8L12 -12M-1 -2L-11 -7" fill="none" stroke="#573c29" strokeWidth={v===2?3.2:2.5} strokeLinecap="round"/>
    <path d="M0 4L-4 8M0 4L4 8M0 4L0 9" fill="none" stroke="#745039" strokeWidth="1.5" strokeLinecap="round"/>
    {leaves.map(([lx,ly,rx,ry],i)=><ellipse key={'leaf-shadow-'+i} cx={lx+1.5} cy={ly+2} rx={rx} ry={ry} fill={i%2?'#174b2b':'#1c542e'} opacity=".9"/>)}
    {leaves.map(([lx,ly,rx,ry],i)=><ellipse key={'leaf-mid-'+i} cx={lx} cy={ly} rx={rx*.9} ry={ry*.88} fill={['#28733a','#398b3e','#236535'][i%3]} stroke="#1b5b31" strokeWidth=".55"/>)}
    {leaves.filter((_,i)=>i%2===0).map(([lx,ly,rx,ry],i)=><ellipse key={'leaf-light-'+i} cx={lx-rx*.2} cy={ly-ry*.25} rx={rx*.58} ry={ry*.48} fill={i%2?'#9acb59':'#78b94b'} opacity=".9"/>)}
    {leaves.filter((_,i)=>i%3===1).map(([lx,ly,rx,ry],i)=><circle key={'leaf-glint-'+i} cx={lx-rx*.35} cy={ly-ry*.48} r={Math.max(1.1,rx*.18)} fill="#c0df79" opacity=".88"/>)}
  </g>;
}


const faTranslations = {
  "CITY": "شهر",
  "EMPIRE": "امپراتوری",
  "HOUSING": "مسکن",
  "TERRITORY": "قلمرو",
  "FAMILY": "خانواده",
  "WARS": "جنگ‌ها",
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
  "COMMERCIAL PROPERTY MARKET": "بازار املاک تجاری",
  "SHOP": "مغازه",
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
  "Real Estate Agent": "مشاور املاک",
  "Taxi Company Owner": "مدیر شرکت تاکسیرانی","Gun Shop Owner": "مدیر اسلحه‌فروشی",
  "PROFESSION": "حرفه",
  "OPEN REAL ESTATE AGENT": "ورود به بخش مشاور املاک",
  "OPEN TAXI COMPANY OWNER": "ورود به بخش تاکسیرانی","OPEN GUN SHOP OWNER": "ورود به بخش اسلحه‌فروشی",
  "Register an eligible commercial office as a real-estate agency. Receive exclusive property sale mandates and earn commission on completed sales.": "یک دفتر تجاری واجد شرایط را به آژانس املاک تبدیل کن، قرارداد انحصاری فروش ملک بگیر و از معاملات موفق کمیسیون دریافت کن.",
  "Register a taxi company, build a fleet of at least five vehicles, recruit drivers and earn from daily operations and passenger rides.": "شرکت تاکسیرانی ثبت کن، ناوگانی با حداقل پنج خودرو بساز، راننده استخدام کن و از فعالیت روزانه و سفرها درآمد داشته باش.",  "Register a commercial office as a gun shop, manage product prices and stock, and hire up to ten employees.": "یک دفتر تجاری را به اسلحه‌فروشی تبدیل کن، قیمت و موجودی کالاها را مدیریت کن و تا ده کارمند استخدام کن.",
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
  "Task assigned. Complete the duty to receive your bonus.": "وظیفه تعیین شد. برای دریافت پاداش آن را کامل کن.",
  "This operation is cooling down.": "این عملیات در دوره انتظار است.",
  "UNKNOWN FAMILY": "خانواده ناشناس",
  "OPERATION IN PROGRESS…": "عملیات در حال انجام…",
  "REVEAL BATTLE RESULT": "نمایش نتیجه نبرد",
  "SELECT A STRIKE TEAM": "تیم حمله را انتخاب کن",
  "START FAMILY BATTLE": "شروع نبرد خانواده",
  "NOT SELECTED": "انتخاب نشده",
  "UNDERWORLD PATH · RANK": "مسیر زیرزمینی · رتبه",
  "GOVERNMENT SERVICE": "خدمات دولتی",
  "NO FIXED SALARY · CRIME PROFITS": "بدون حقوق ثابت · درآمد از جرم",
  "NOT AVAILABLE": "در دسترس نیست",
  "✓ PROPERTY TRADING ENABLED": "✓ معامله املاک فعال است",
  "START OPERATION": "شروع عملیات",
  "CREW IN THE FIELD": "گروه در میدان است",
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
  "SAVING…": "در حال ذخیره…",
  "CITY MARKET": "بازار شهر",
  "NEXORA CITY · SHARED PLAYER MARKET": "NEXORA CITY · بازار مشترک بازیکنان",
  "A single marketplace for player-owned property and vehicles. Every completed purchase is settled through the secure city wallet, with ownership updated in the same transaction.": "بازار یکپارچه املاک و خودروهای بازیکنان. همه خریدها از کیف پول امن شهر تسویه می‌شوند و مالکیت در همان تراکنش منتقل می‌شود.",
  "ACTIVE PROPERTY LISTINGS": "آگهی‌های فعال املاک",
  "ACTIVE VEHICLE LISTINGS": "آگهی‌های فعال خودرو",
  "YOUR WALLET": "کیف پول شما",
  "REFRESH CITY MARKET": "به‌روزرسانی بازار شهر",
  "PROPERTY MARKET": "بازار املاک",
  "No active property listings are available.": "در حال حاضر آگهی فعال ملکی وجود ندارد.",
  "REAL ESTATE": "املاک",
  "CITY PROPERTY": "ملک شهری",
  "COMMERCIAL UNIT": "واحد تجاری",
  "District": "منطقه",
  "City district": "منطقه شهری",
  "Floor": "طبقه",
  "Asking price": "قیمت پیشنهادی",
  "REVOKE YOUR LISTING": "لغو آگهی من",
  "UNAVAILABLE": "در دسترس نیست",
  "INSUFFICIENT FUNDS": "موجودی کافی نیست",
  "BUY PROPERTY": "خرید ملک",
  "PLAYER VEHICLE MARKET": "بازار خودروهای بازیکنان",
  "No player vehicles are currently listed for sale.": "در حال حاضر خودرویی برای فروش ثبت نشده است.",
  "PLAYER VEHICLE": "خودروی بازیکن",
  "Condition": "وضعیت",
  "CANCEL YOUR LISTING": "لغو آگهی من",
  
  "BUY VEHICLE": "خرید خودرو",
  "To publish a property, use REAL ESTATE. To publish a vehicle, use CAR MARKET. Both appear here automatically.": "برای ثبت ملک از بخش املاک و برای ثبت خودرو از بازار خودرو استفاده کن؛ هر دو به‌صورت خودکار اینجا نمایش داده می‌شوند.",
  "DAILY TASKS COMPLETED": "تسک‌های انجام‌شده امروز",
  "HOURLY PAY RANGE": "محدوده دستمزد ساعتی",
  "NO DIPLOMA REQUIRED": "بدون نیاز به مدرک",
  "PAY PER TASK": "پرداخت براساس تسک",
  "DAILY LIMIT": "محدودیت روزانه",
  "Store Clerk": "کارمند فروشگاه",
  "Restaurant Waiter": "گارسون رستوران",
  "Warehouse Worker": "کارگر انبار",
  "Gas Station Attendant": "متصدی پمپ بنزین",
  "Street Cleaner": "پاکبان شهری",
  "Construction Helper": "کمک‌کار ساختمانی",
  "Parking Attendant": "متصدی پارکینگ",
  "Delivery Courier": "پیک موتوری",
  "EXAMPLE TASKS": "نمونه تسک‌ها",
  "COMPLETE TASK": "انجام تسک",
  "COMPLETED ✓": "انجام شد ✓",
  " / HOUR": " / ساعت",
  "Help customers, operate the checkout and keep shelves stocked.": "پاسخ‌گویی به مشتریان، کار با صندوق و چیدن اجناس.",
  "Serve 5 customers": "پاسخ‌گویی به ۵ مشتری",
  "Restock 2 shelves": "چیدن اجناس در ۲ قفسه",
  "Organize the drinks cooler": "مرتب‌سازی یخچال نوشیدنی‌ها",
  "Check the stock list": "بررسی فهرست موجودی کالا",
  "Take orders, serve meals and prepare the dining area.": "ثبت سفارش، سرو غذا و آماده‌سازی سالن.",
  "Take 4 table orders": "ثبت سفارش ۴ میز",
  "Serve 4 meals": "سرو ۴ وعده غذا",
  "Clear 5 tables": "جمع‌آوری ۵ میز",
  "Prepare the dining area": "آماده‌سازی سالن غذاخوری",
  "Sort packages, count inventory and prepare outgoing orders.": "تفکیک بسته‌ها، شمارش موجودی و آماده‌سازی سفارش‌های خروجی.",
  "Sort 10 packages": "تفکیک ۱۰ بسته",
  "Load a delivery pallet": "بارگیری یک پالت محموله",
  "Count warehouse inventory": "شمارش موجودی انبار",
  "Prepare a dispatch order": "آماده‌سازی سفارش ارسال",
  "Refuel vehicles, maintain the pumps and restock the station shop.": "سوخت‌گیری خودروها، رسیدگی به نازل‌ها و چیدن اجناس فروشگاه.",
  "Refuel 3 vehicles": "سوخت‌گیری ۳ خودرو",
  "Clean the fuel pumps": "تمیزکردن نازل‌های سوخت",
  "Restock the station shop": "تکمیل موجودی فروشگاه جایگاه",
  "Inspect the forecourt": "بازرسی محوطه جایگاه",
  "Keep public streets, bins and bus stops clean.": "نظافت خیابان‌ها، سطل‌های زباله و ایستگاه‌های اتوبوس.",
  "Sweep one street block": "جاروکردن یک بلوک خیابان",
  "Empty 4 public bins": "تخلیه ۴ سطل زباله شهری",
  "Clean a bus stop": "نظافت یک ایستگاه اتوبوس",
  "Collect street litter": "جمع‌آوری زباله‌های خیابان",
  "Carry materials, prepare cement and keep the worksite organized.": "حمل مصالح، آماده‌سازی سیمان و مرتب‌سازی محل ساخت‌وساز.",
  "Carry construction materials": "حمل مصالح ساختمانی",
  "Prepare a cement mix": "آماده‌سازی مخلوط سیمان",
  "Organize worksite tools": "مرتب‌سازی ابزار کارگاه",
  "Clear construction debris": "جمع‌آوری نخاله‌های ساختمانی",
  "Register parked cars, guide drivers and manage the parking area.": "ثبت خودروها، راهنمایی رانندگان و مدیریت محوطه پارکینگ.",
  "Register 5 parked cars": "ثبت ۵ خودروی پارک‌شده",
  "Guide 4 cars into spaces": "راهنمایی ۴ خودرو به محل پارک",
  "Manage the parking exit": "مدیریت خروجی پارکینگ",
  "Inspect the parking lot": "بازرسی محوطه پارکینگ",
  "Collect orders and deliver parcels around the city.": "دریافت سفارش‌ها و تحویل بسته‌ها در سطح شهر.",
  "Deliver a package": "تحویل یک بسته",
  "Collect a store order": "دریافت سفارش از فروشگاه",
  "Confirm a customer delivery": "تأیید تحویل سفارش به مشتری",
  "Return undelivered parcels": "بازگرداندن بسته‌های تحویل‌نشده",
  "TASK-BASED PAY": "پرداخت براساس تسک",
  "You have already completed this task today.": "این تسک را امروز قبلاً انجام داده‌ای.",
  "You have reached the daily limit of 10 tasks.": "به سقف روزانه ۱۰ تسک رسیده‌ای.",
  "Task completed.": "تسک انجام شد.",
  " MIN · ": " دقیقه · ",
  " REWARD": " پاداش",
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
    {id:'office',icon:'▤',label:'War Office',desc:'Plan your next operation',title:'War Planning Office',detail:'Plan street operations, track your story objectives and send specialists into the field.',action:'VIEW OPERATIONS',tab:'family'},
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
    {id:'briefing',icon:'▤',label:'Briefing Room',desc:'Prepare family operations',title:'Briefing Room',detail:'Review the next operation and choose the right specialist.',action:'PLAN OPERATIONS',tab:'family'}
  ]},
  Warehouse:{sign:'▦',subtitle:'STORAGE & LOGISTICS',rooms:[
    {id:'main',icon:'▦',label:'Storage Floor',desc:'Family inventory space',title:'Storage Floor',detail:'A broad storage floor supports the family supply network. Property upgrades improve its value to the empire.',action:'VIEW PORTFOLIO',tab:'empire'},
    {id:'loading',icon:'⇄',label:'Loading Dock',desc:'Goods in transit',title:'Loading Dock',detail:'Deliveries arrive and leave through the loading dock. Keep the operation upgraded and productive.',action:'VIEW OPERATIONS',tab:'family'},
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
    {id:'dispatch',icon:'⇄',label:'Dispatch Room',desc:'Coordinate the crew',title:'Dispatch Room',detail:'Your specialists are ready for new assignments when they are not already in the field.',action:'SEND THE CREW',tab:'family'}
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
  const isThreePreview = new URLSearchParams(window.location.search).get('renderer') === 'three';
  const [cameraMode, setCameraMode] = useState('free');
  const [playerPosition, setPlayerPosition] = useState({x:1300,y:1600});
  const [playerTarget, setPlayerTarget] = useState(null);
  const [isWalking, setIsWalking] = useState(false);
  const [trafficCars, setTrafficCars] = useState([]);
  const [trafficSignalTime, setTrafficSignalTime] = useState(0);
  const trafficRoutes = (() => {
    // One directed lane around each block. Route corners map to the shared
    // 5x5 junction grid; each corner records the incoming travel direction.
    const verticals=[630,962,1294,1626,1958], horizontals=[740,1170,1600,2030,2460], laneOffset=8;
    const routes=[];
    for(let row=0;row<horizontals.length-1;row++){for(let col=0;col<verticals.length-1;col++){
      const left=verticals[col]+16+laneOffset,right=verticals[col+1]+16-laneOffset;
      const top=horizontals[row]+20+laneOffset,bottom=horizontals[row+1]+20-laneOffset;
      const points=[[left,top],[right,top],[right,bottom],[left,bottom]];
      const lengths=points.map((p,i)=>{const q=points[(i+1)%points.length];return Math.hypot(q[0]-p[0],q[1]-p[1]);});
      const cumulative=[0];lengths.forEach(v=>cumulative.push(cumulative[cumulative.length-1]+v));
      const intersections=[`${row}-${col+1}`,`${row+1}-${col+1}`,`${row+1}-${col}`,`${row}-${col}`];
      routes.push({points,lengths,cumulative,total:cumulative[cumulative.length-1],intersections});
    }}
    return routes;
  })();
  const trafficRoutesKey=trafficRoutes.map(route=>route.points.map(point=>point.join(',')).join(';')).join('|');
  const intersectionSignals=Array.from({length:5},(_,row)=>Array.from({length:5},(_,col)=>({id:`${row}-${col}`,x:646+col*332,y:760+row*430}))).flat();
  const signalFor=(intersectionId,direction,now)=>{
    const phaseDuration=6000,phase=Math.floor(now/phaseDuration)%4,elapsed=now%phaseDuration;
    if(phase!==direction)return 'red';
    if(elapsed<4500)return 'green';
    if(elapsed<5500)return 'yellow';
    return 'red';
  };
  useEffect(() => {
    const colors=['#e74b4b','#328fe5','#f2b638','#f1f0e9','#36b77a','#9b6bd3','#ef8735','#4ec5c8','#d85c91','#8b98a5','#e6d34a','#4775d6','#e66b36','#5c9b57','#d0a2e8','#8e6d4d'];
    const perRoute=Array(trafficRoutes.length).fill(0);for(let id=0;id<50;id++)perRoute[id%trafficRoutes.length]++;
    const used=Array(trafficRoutes.length).fill(0);
    const cars=Array.from({length:50},(_,id)=>{const routeIndex=id%trafficRoutes.length,slot=used[routeIndex]++,count=perRoute[routeIndex],route=trafficRoutes[routeIndex];return {id,color:colors[id%colors.length],routeIndex,progress:route.total*slot/count};});
    setTrafficCars(cars.map(car=>({...car})));
    let frame=0,last=0,lastPaint=0;
    const animate=now=>{
      const dt=Math.min(.05,(now-(last||now))/1000);last=now;
      const next=cars.map(car=>({...car}));
      const orderedByRoute=trafficRoutes.map((_,routeIndex)=>cars.filter(car=>car.routeIndex===routeIndex).sort((a,b)=>a.progress-b.progress));
      next.forEach(car=>{
        const route=trafficRoutes[car.routeIndex],current=car.progress%route.total;
        const ordered=orderedByRoute[car.routeIndex],index=ordered.findIndex(other=>other.id===car.id),leader=ordered[(index+1)%ordered.length];
        const gap=(leader.progress-current+route.total)%route.total,advance=58*dt;
        if(gap<=49+advance)return;
        let segment=0;while(segment<route.lengths.length-1&&current>=route.cumulative[segment+1])segment++;
        const nextCorner=route.cumulative[segment+1],distanceToCorner=nextCorner-current;
        const intersectionId=route.intersections[segment],signal=signalFor(intersectionId,segment,now);
        const stopLine=42;
        if(signal!=='green'&&distanceToCorner<=stopLine+advance){
          car.progress=Math.max(current,nextCorner-stopLine);
          return;
        }
        car.progress=(current+Math.min(advance,gap-49))%route.total;
      });
      cars.splice(0,cars.length,...next);
      if(now-lastPaint>45){lastPaint=now;setTrafficCars(cars.map(car=>({...car})));setTrafficSignalTime(now);}
      frame=requestAnimationFrame(animate);
    };
    frame=requestAnimationFrame(animate);
    return()=>cancelAnimationFrame(frame);
  }, [trafficRoutesKey]);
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
  // Road centerlines mirror the actual SVG street network. The last value
  // is the protected half-width including a safe building/sidewalk margin.
  const cityRoadSegments = [
    [120,740,2480,740,16],[120,1170,2480,1170,16],[120,1600,2480,1600,16],
    [120,2030,2480,2030,16],[120,2460,2480,2460,16],
    [630,120,630,3070,16],[962,120,962,3070,16],[1294,120,1294,3070,16],
    [1626,120,1626,3070,16],[1958,120,1958,3070,16]
  ];
  const distanceToRoadSegment = (px,py,[x1,y1,x2,y2]) => {
    const dx=x2-x1,dy=y2-y1;
    const t=clamp(((px-x1)*dx+(py-y1)*dy)/(dx*dx+dy*dy||1),0,1);
    return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
  };
  // Reject parcels whose footprint would overlap a road corridor.
  // This helper is used while the 36-block / 144-quarter-block plan is built.
  const isRoadClear = (x,y,rx,ry) => !cityRoadSegments.some(segment => {
    const halfRoadWidth = segment[4] || 0;
    const parcelRadius = Math.max(rx,ry)*0.6;
    return distanceToRoadSegment(x,y,segment) < halfRoadWidth + parcelRadius + 12;
  });
  // All city assets are assigned together to collision-free, off-street parcels.
  const commercialShopDisplayPositions = new Map();
  // One shared block plan drives both parcel boundaries and buildings.
  // Every block is inset from the street corridors; the civic square and parks stay clear.
  // Canonical city grid: 6 columns × 6 rows = 36 numbered blocks.
  // Every block is divided into four independently allocatable quarter-block sectors.
  const cityBlockColumns=[[330,630],[662,962],[994,1294],[1326,1626],[1658,1958],[1990,2290]];
  const cityBlockRows=[[350,740],[780,1170],[1210,1600],[1640,2030],[2070,2460],[2500,2890]];
  const cityBuildingPlan=[
    [
      ['home','home','home','home'],
      ['home','shop','police','home'],
      ['townhall','green','green','green'],
      ['home','home','home','home'],
      ['home','home','home','shop'],
      ['club','casino','tower','park']
    ],
    [
      ['shop','home','home','home'],
      ['home','home','hospital','bank'],
      ['largeHome','largeHome','largeHome','largeHome'],
      ['gunshop','park','court','home'],
      ['home','home','home','home'],
      ['home','home','home','home']
    ],
    [
      ['home','park','home','home'],
      ['club','home','home','home'],
      ['casino','home','home','home'],
      ['police','home','home','home'],
      ['gunshop','taxi','home','home'],
      ['shop','home','home','home']
    ],
    [
      ['gunshop','home','home','home'],
      ['home','home','home','home'],
      ['home','shop','home','home'],
      ['bank','hospital','home','home'],
      ['realtor','home','home','home'],
      ['realtor','home','home','home']
    ],
    [
      ['home','realtor','home','home'],
      ['shop','home','home','home'],
      ['taxi','park','home','home'],
      ['home','shop','home','home'],
      ['realtor','home','home','home'],
      ['taxi','home','home','home']
    ],
    [
      ['bank','home','home','home'],
      ['casino','home','home','home'],
      ['shop','home','home','home'],
      ['club','home','home','home'],
      ['gunshop','home','home','home'],
      ['taxi','park','home','home']
    ]
  ];
  const cityBlockParks=[];
  const plannedCityBlocks=[];
  cityBlockRows.forEach(([y1,y2],ri)=>cityBlockColumns.forEach(([x1,x2],ci)=>{
    const cx=(x1+x2)/2,cy=(y1+y2)/2;
    const commercial=(ri===1&&[1,3,4].includes(ci))||(ri===3&&[0,4].includes(ci))||(ri===4&&[2,3].includes(ci));
    const industrial=ri===5&&[0,4,5].includes(ci);
    plannedCityBlocks.push({blockNumber:ri*6+ci+1,x:x1+18,y:y1+18,w:x2-x1-36,h:y2-y1-36,ri,ci,commercial,industrial});
  }));
  // Reserve permanent parks and landmarks before creating the 144 quarter-block slots.
  const fixedParkFootprints=[
    {x:2213,y:647,rx:56,ry:78},
    {x:1549,y:887,rx:56,ry:78},
    {x:553,y:1317,rx:56,ry:78},
    {x:1217,y:2177,rx:56,ry:78},
    {x:2213,y:2607,rx:56,ry:78},
    {x:1217,y:457,rx:56,ry:78},
    {x:1071,y:647,rx:56,ry:78},
    {x:1217,y:647,rx:56,ry:78}
  ];
  const fixedLandmarkFootprints=[
    {x:1144,y:545,rx:70,ry:85}
  ];
  const overlapsCityFootprint=(x,y,rx,ry,p,gap=18)=>
    Math.abs(x-p.x)<rx+p.rx+gap&&Math.abs(y-p.y)<ry+p.ry+gap;
  const quarterBlockSlots=[];
  plannedCityBlocks.forEach(block=>{
    const halfW=block.w/2,halfH=block.h/2;
    for(let sector=1;sector<=4;sector++){
      const col=(sector-1)%2,row=Math.floor((sector-1)/2);
      const x=block.x+col*halfW+halfW/2;
      const y=block.y+row*halfH+halfH/2;
      const rx=Math.max(28,halfW/2-10),ry=Math.max(34,halfH/2-10);
      const reserved=[...fixedParkFootprints,...fixedLandmarkFootprints]
        .some(p=>overlapsCityFootprint(x,y,rx,ry,p,8));
      if(!reserved&&isRoadClear(x,y,rx,ry)){
        quarterBlockSlots.push({blockNumber:block.blockNumber,sector,x,y,rx,ry,commercial:block.commercial,industrial:block.industrial});
      }
    }
  });
  const occupiedCityFootprints=[...fixedParkFootprints,...fixedLandmarkFootprints].map(p=>({...p}));
  const availableQuarterSlots=[...quarterBlockSlots];
  const plannedVisualSlots=[];
  cityBuildingPlan.forEach((row,ri)=>row.forEach((block,ci)=>block.forEach((type,sector)=>{
    if(type==='empty'||type==='green')return;
    const blockX=330+ci*332,blockY=350+ri*430;
    const col=(sector%2),rowIndex=Math.floor(sector/2);
    const position=type==='townhall'
      ? {x:1144,y:545,rx:70,ry:85}
      : {x:blockX+12+col*146+65,y:blockY+12+rowIndex*190+95,rx:56,ry:78};
    plannedVisualSlots.push({...position,type,blockNumber:ri*6+ci+1,sector:sector+1});
  })));
  const availableVisualSlots=[...plannedVisualSlots];
  const allocateCityFootprint=(entity,kind,plannedType)=>{
    // Town Hall is the sole exception: it occupies the landscaped central civic plaza.
    if(kind==='civic'&&entity.building_type==='city_hall'){
      const hall={x:1144,y:545,rx:70,ry:85,blockNumber:3,sector:1,civicPlaza:true};
      const visualIndex=availableVisualSlots.findIndex(slot=>slot.type==='townhall');
      if(visualIndex>=0)availableVisualSlots.splice(visualIndex,1);
      occupiedCityFootprints.push(hall);
      return hall;
    }
    const plannedIndex=plannedType?availableVisualSlots.findIndex(slot=>slot.type===plannedType):-1;
    if(plannedIndex>=0){
      const chosen=availableVisualSlots.splice(plannedIndex,1)[0];
      const quarterIndex=availableQuarterSlots.findIndex(slot=>slot.blockNumber===chosen.blockNumber&&slot.sector===chosen.sector);
      if(quarterIndex>=0)availableQuarterSlots.splice(quarterIndex,1);
      const position={...chosen};
      occupiedCityFootprints.push(position);
      return position;
    }
    const rawX=kind==='residential'?Number(entity.map_x)*26:Number(entity.x)*26;
    const rawY=kind==='residential'?Number(entity.map_y)*32:Number(entity.y)*32;
    const preferred={x:Number.isFinite(rawX)?rawX:1300,y:Number.isFinite(rawY)?rawY:1600};
    const candidates=availableQuarterSlots.filter(slot=>
      (kind!=='commercial'||slot.commercial)&&
      (kind!=='industrial'||slot.industrial)&&
      !occupiedCityFootprints.some(o=>overlapsCityFootprint(slot.x,slot.y,slot.rx,slot.ry,o,10))
    );
    if(!candidates.length)return null;
    candidates.sort((a,b)=>
      Math.hypot(a.x-preferred.x,a.y-preferred.y)-Math.hypot(b.x-preferred.x,b.y-preferred.y)
    );
    const chosen=candidates[0];
    availableQuarterSlots.splice(availableQuarterSlots.indexOf(chosen),1);
    const position={...chosen};
    occupiedCityFootprints.push(position);
    return position;
  };
  const cityStructurePositions=new Map();
  const residentialBuildingPositions=new Map();
  const visualTypeForBuilding=(type,source)=>({
    city_hall:'townhall',hospital:'hospital',police:'police',bank:'bank',
    park:'park',factory:'factory',office:'realtor',garage:'taxi',warehouse:'factory',
    nightclub:'club',club:'club',casino:'casino',taxi:'taxi',taxi_stand:'taxi',realtor:'realtor',real_estate:'realtor',
    gunshop:'gunshop',gun_shop:'gunshop',shop:'shop',commercial:'shop',
    residential:'home',apartment:'largeHome',large_residential:'largeHome',
    tower:'tower',courthouse:'court',court:'court'
  })[type]||(source==='residential'?'home':null);
  const cityEntityQueue=[
    ...cityStructures.map(entity=>({entity,kind:entity.building_type==='park'?'park':['city_hall','hospital','police','bank','office'].includes(entity.building_type)?'civic':'public',visualType:visualTypeForBuilding(entity.building_type,'public'),source:'public'})),
    ...residentialBuildings.map(entity=>({entity,kind:entity.building_type==='commercial'?'commercial':'residential',visualType:visualTypeForBuilding(entity.building_type,'residential'),source:'residential'}))
  ].sort((a,b)=>{
    const priority=k=>k==='park'?0:k==='civic'?1:k==='commercial'?2:k==='public'?3:4;
    return priority(a.kind)-priority(b.kind);
  });
  cityEntityQueue.forEach(({entity,kind,source,visualType})=>{
    const position=allocateCityFootprint(entity,kind,visualType);
    if(!position)return;
    if(source==='residential')residentialBuildingPositions.set(entity.id,position);
    else cityStructurePositions.set(entity.id,position);
    if(kind==='commercial')commercialShopDisplayPositions.set(entity.id,position);
  });
  const plotPositions=new Map();
  plots.forEach(plot=>{
    const position=allocateCityFootprint(plot,'plot');
    if(position)plotPositions.set(plot.id,position);
  });
  const personalBuildingPositions=new Map();
  buildings.forEach(building=>{
    const matchingPlot=plots.find(plot=>Math.abs(Number(plot.x)-Number(building.x))<.001&&Math.abs(Number(plot.y)-Number(building.y))<.001);
    const position=matchingPlot?plotPositions.get(matchingPlot.id):allocateCityFootprint(building,'personal');
    if(position)personalBuildingPositions.set(building.id,position);
  });
  const cityAdminBuildSlots=availableQuarterSlots.slice(0,24);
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
      pinch.current = { distance: Math.hypot(pts[0].x-pts[1].x, pts[0].y-pts[1].y), zoom: view.zoom, centerX:(pts[0].x+pts[1].x)/2, centerY:(pts[0].y+pts[1].y)/2, viewX:view.x, viewY:view.y };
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
        const pinchCenterX=(pts[0].x+pts[1].x)/2;
        const pinchCenterY=(pts[0].y+pts[1].y)/2;
        setView(v => {
          const start=pinch.current;
          const zoom = clamp(start.zoom * distance / Math.max(1,start.distance), 0.01, 0.65);
          const ratio=zoom/start.zoom;
          const rect=viewport.current?.getBoundingClientRect();
          const baseX=start.centerX-(rect?.left||0)-(rect?.width||0)/2;
          const baseY=start.centerY-(rect?.top||0)-(rect?.height||0)/2;
          const nextCenterX=pinchCenterX-(rect?.left||0)-(rect?.width||0)/2;
          const nextCenterY=pinchCenterY-(rect?.top||0)-(rect?.height||0)/2;
          const x=nextCenterX-(baseX-start.viewX)*ratio;
          const y=nextCenterY-(baseY-start.viewY)*ratio;
          const max=limits(zoom);
          return {zoom,x:clamp(x,-max.x,max.x),y:clamp(y,-max.y,max.y)};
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
      const projectedX = 1.06 * (position.x - position.y) + 4218;
      const projectedY = 0.612 * (position.x + position.y) + 3025;
      const x = -(projectedX - worldWidth / 2) * v.zoom;
      const y = -(projectedY - worldHeight / 2) * v.zoom;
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
        const projectedX=(e.clientX-rect.left-rect.width/2-view.x)/view.zoom+worldWidth/2;
        const projectedY=(e.clientY-rect.top-rect.height/2-view.y)/view.zoom+worldHeight/2;
        const u=(projectedX-4218)/1.06, v=(projectedY-3025)/0.612;
        const x=clamp((u+v)/2,120,2480);
        const y=clamp((v-u)/2,120,3080);
        const next={x,y};
        setPlayerTarget(next);
      }
    }
  }
  function zoomAtPoint(amount, clientX, clientY) {
    const rect=viewport.current?.getBoundingClientRect();
    if(!rect){zoomBy(amount);return;}
    const px=clientX-rect.left-rect.width/2,py=clientY-rect.top-rect.height/2;
    setView(v=>{
      const zoom=clamp(v.zoom*amount,.01,.65),ratio=zoom/v.zoom;
      const max=limits(zoom);
      return {zoom,x:clamp(px-(px-v.x)*ratio,-max.x,max.x),y:clamp(py-(py-v.y)*ratio,-max.y,max.y)};
    });
  }
  function handleMapWheel(e) {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) { zoomAtPoint(e.deltaY < 0 ? 1.08 : 1/1.08,e.clientX,e.clientY); return; }
    setView(v => { const max=limits(v.zoom); const scale=e.deltaMode===1?18:e.deltaMode===2?(viewport.current?.clientHeight||600):1; return {...v,x:clamp(v.x-e.deltaX*scale,-max.x,max.x),y:clamp(v.y-e.deltaY*scale,-max.y,max.y)}; });
  }
  function handleMapDoubleClick(e) {
    if(e.target.closest('button,[role="button"]'))return;
    e.preventDefault();
    zoomAtPoint(1.25,e.clientX,e.clientY);
  }
  function zoomBy(amount) {
    setView(v => {
      const zoom=clamp(v.zoom*amount,0.01,0.65);
      const ratio=zoom/v.zoom;
      const max=limits(zoom);
      return {zoom,x:clamp(v.x*ratio,-max.x,max.x),y:clamp(v.y*ratio,-max.y,max.y)};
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
      const fitZoom = Math.min(rect.width / worldWidth, rect.height / worldHeight) * 0.94;
      const zoom = clamp(fitZoom, 0.01, 0.5);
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
    // Nexora map stage: render only the SVG map. Phaser is deliberately not
    // initialized while the SVG renderer is active, preventing competing
    // canvases, WebGL context work, and pointer/wheel interaction conflicts.
    return undefined;
  }, []);

  return <div ref={viewport} className={'map-shell '+(isNight?'city-night':'city-day')} onDoubleClick={handleMapDoubleClick} onWheel={handleMapWheel} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}>
    <div className="map-world" style={{transform: 'translate(calc(-50% + '+view.x+'px), calc(-50% + '+view.y+'px)) scale('+view.zoom+')' }}>
      <div className="phaser-host" ref={host}>
        {isThreePreview ? <ThreeCityMap isNight={isNight}/> : <svg className="ios-city-map nexora-empty-grid" viewBox="0 0 2600 3800" role="img" aria-label="Nexora City 6 by 6 city map with 144 plot sections and assigned structures">
          <defs>
            <linearGradient id="nc-ocean" x1="0" y1="0" x2="0.9" y2="1"><stop stopColor="#397b8b"/><stop offset=".48" stopColor="#155267"/><stop offset="1" stopColor="#092b3c"/></linearGradient>
            <radialGradient id="nc-sea-glow" cx=".5" cy=".45" r=".72"><stop stopColor="#7fc0c5" stopOpacity=".3"/><stop offset="1" stopColor="#052331" stopOpacity=".18"/></radialGradient>
            <linearGradient id="nc-sand" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#f0d99d"/><stop offset=".55" stopColor="#d6bd82"/><stop offset="1" stopColor="#b69a67"/></linearGradient>
            <linearGradient id="nc-land" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#78936b"/><stop offset="1" stopColor="#536f54"/></linearGradient>
            <pattern id="nc-water-lines" width="130" height="90" patternUnits="userSpaceOnUse"><path d="M8 24q28 -9 56 0t56 0M-40 68q28 -9 56 0t56 0" fill="none" stroke="#d2eeee" strokeWidth="2" opacity=".22"/></pattern>
            {/* MF GRAPHICS STAGE 08 · asphalt aggregate and paving texture */}
            <pattern id="nc-asphalt-grain" width="46" height="38" patternUnits="userSpaceOnUse">
              <circle cx="5" cy="8" r="1.2" fill="#c2c9bd" opacity=".22"/>
              <circle cx="26" cy="17" r=".9" fill="#d2d0bd" opacity=".2"/>
              <circle cx="39" cy="31" r="1.1" fill="#101a18" opacity=".32"/>
              <path d="M13 29l5 -1M31 5l4 1" stroke="#d1d6c9" strokeWidth=".8" opacity=".16"/>
            </pattern>
            <pattern id="nc-sidewalk-grain" width="34" height="34" patternUnits="userSpaceOnUse">
              <path d="M0 0H34V34H0Z" fill="none" stroke="#eee2c2" strokeWidth="1" opacity=".2"/>
              <path d="M4 8l5 -2M22 25l5 -2" stroke="#fff1d2" strokeWidth="1" opacity=".25"/>
            </pattern>
            <clipPath id="nc-island-clip"><path d="M470 105 Q650 55 820 105 Q1010 50 1190 95 Q1380 45 1570 100 Q1770 55 1940 120 Q2290 170 2440 470 Q2500 650 2450 850 Q2510 1040 2455 1240 Q2510 1450 2450 1660 Q2500 1880 2440 2070 Q2500 2320 2350 2580 Q2240 2800 1980 2920 Q1780 3020 1570 2990 Q1350 3080 1160 3015 Q950 3090 770 3015 Q500 3060 290 2860 Q95 2670 145 2420 Q80 2200 140 1990 Q80 1780 140 1570 Q75 1360 135 1150 Q70 920 150 710 Q120 420 300 230 Q380 145 470 105Z"/></clipPath>
          </defs>
          <rect width="2600" height="3200" fill="url(#nc-ocean)"/>
          <rect width="2600" height="3200" fill="url(#nc-sea-glow)"/>
          <rect width="2600" height="3200" fill="url(#nc-water-lines)"/>
          {/* MF GRAPHICS STAGE 07 · distant drifting cloud wisps, kept outside the island footprint */}
          <g className="city-cloud-layer" pointerEvents="none" fill="none" stroke="#d7e5df" strokeLinecap="round">
            <g className="city-cloud city-cloud-a" opacity=".34">
              <path d="M92 360q35 -28 70 0q28 -24 58 0M120 374h115" strokeWidth="13"/>
              <path d="M145 350q22 -18 44 0" strokeWidth="5" opacity=".65"/>
            </g>
            <g className="city-cloud city-cloud-b" opacity=".27">
              <path d="M2200 260q34 -24 67 0q27 -20 54 0M2230 274h115" strokeWidth="11"/>
              <path d="M2260 250q20 -16 39 0" strokeWidth="4" opacity=".6"/>
            </g>
            <g className="city-cloud city-cloud-c" opacity=".22">
              <path d="M2380 2200q30 -22 60 0q24 -18 48 0M2405 2213h100" strokeWidth="10"/>
            </g>
          </g>
          <path d="M470 105 Q650 55 820 105 Q1010 50 1190 95 Q1380 45 1570 100 Q1770 55 1940 120 Q2290 170 2440 470 Q2500 650 2450 850 Q2510 1040 2455 1240 Q2510 1450 2450 1660 Q2500 1880 2440 2070 Q2500 2320 2350 2580 Q2240 2800 1980 2920 Q1780 3020 1570 2990 Q1350 3080 1160 3015 Q950 3090 770 3015 Q500 3060 290 2860 Q95 2670 145 2420 Q80 2200 140 1990 Q80 1780 140 1570 Q75 1360 135 1150 Q70 920 150 710 Q120 420 300 230 Q380 145 470 105Z" fill="url(#nc-sand)" stroke="#f5e4b7" strokeWidth="28"/>
          <path d="M470 145 Q650 95 820 145 Q1010 90 1190 135 Q1380 85 1570 140 Q1770 95 1940 160 Q2250 205 2400 480 Q2460 650 2410 850 Q2470 1040 2415 1240 Q2470 1450 2410 1660 Q2460 1880 2400 2070 Q2460 2320 2310 2560 Q2200 2760 1960 2880 Q1780 2980 1570 2950 Q1350 3040 1160 2965 Q950 3015 770 2965 Q520 3000 330 2820 Q145 2640 190 2420 Q135 2200 190 1990 Q135 1780 190 1570 Q130 1360 185 1150 Q125 920 200 710 Q175 440 330 270 Q400 185 470 145Z" fill="url(#nc-land)" stroke="#c6ad79" strokeWidth="9"/>
          <g clipPath="url(#nc-island-clip)">
            <rect x="120" y="80" width="2400" height="3000" fill="url(#nc-land)"/>
            <path d="M260 280H2340V2920H260Z" fill="#6f8964" opacity=".38"/>
            <rect x="260" y="280" width="2080" height="2640" rx="34" fill="#252d2a" stroke="#c9b783" strokeWidth="10"/>
            <rect x="284" y="304" width="2032" height="2592" rx="23" fill="#3c4640" stroke="#9b987b" strokeWidth="5"/>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#171e1d" strokeWidth="54"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#515b54" strokeWidth="43"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" fill="none" stroke="url(#nc-asphalt-grain)" strokeWidth="40" opacity=".72" pointerEvents="none"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#c5b990" strokeWidth="2.5" strokeDasharray="18 22" opacity=".72"/>
            </g>
            <g>
              {Array.from({length:6},(_,i)=>{
                const x=330+i*332, y=350;
                return <g key={'nexora-main-column-'+i}>
                  {i>0&&<g><rect x={x-32} y="320" width="32" height="2560" fill="#252d2a"/><path d={'M'+(x-16)+' 340V2860'} stroke="#c4b990" strokeWidth="2" strokeDasharray="15 22" opacity=".7"/></g>}
                </g>;
              })}
              {Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>{
                const x=330+c*332,y=350+r*430,w=300,h=390;
                return <g key={'nexora-block-'+(r*6+c+1)}>
                  <rect x={x-7} y={y-7} width={w+14} height={h+14} rx="12" fill="#202725" stroke="#d0c39b" strokeWidth="3"/>
                  <rect x={x} y={y} width={w} height={h} rx="8" fill="#7e9870" stroke="#b9b08d" strokeWidth="5"/>
                  {r===0&&c===2?<g className="townhall-civic-plaza">
                    <rect x={x+8} y={y+8} width={w-16} height={h-16} rx="14" fill="#668d59" stroke="#d7d0a8" strokeWidth="4"/>
                    <path d={'M'+(x+24)+' '+(y+195)+'H'+(x+w-24)+' M'+(x+150)+' '+(y+24)+'V'+(y+h-24)} stroke="#d9c99c" strokeWidth="13" strokeLinecap="round" fill="none"/>
                    <path d={'M'+(x+24)+' '+(y+195)+'H'+(x+w-24)+' M'+(x+150)+' '+(y+24)+'V'+(y+h-24)} stroke="#f0e5c4" strokeWidth="2" strokeDasharray="7 9" fill="none"/>
                    {[[x+35,y+42],[x+265,y+42],[x+35,y+345],[x+265,y+345],[x+45,y+195],[x+255,y+195]].map(([tx,ty],i)=><MapTree key={'plaza-tree-'+i} x={tx} y={ty} variant={i%3} scale={0.88}/>)}
                    <rect x={x+18} y={y+18} width="264" height="354" rx="12" fill="none" stroke="#b6c98a" strokeWidth="2" strokeDasharray="5 8" opacity=".7"/>
                  </g>:<g fill="#93a983" stroke="#e0d3ac" strokeWidth="3">
                    <rect x={x+12} y={y+12} width="130" height="176" rx="8"/>
                    <rect x={x+158} y={y+12} width="130" height="176" rx="8"/>
                    <rect x={x+12} y={y+202} width="130" height="176" rx="8"/>
                    <rect x={x+158} y={y+202} width="130" height="176" rx="8"/>
                  </g>}
                  <g className={'nexora-row-buildings row-'+(r+1)}>
                    {(()=>{
                      const plans=cityBuildingPlan;
                      const labels={home:'HOME',shop:'SHOP',gunshop:'GUN SHOP',hospital:'HOSPITAL',bank:'BANK',court:'COURTHOUSE',largeHome:'LARGE RESIDENCE',police:'POLICE',townhall:'TOWN HALL',park:'PARK',club:'CLUB',casino:'CASINO',tower:'SKY TOWER',taxi:'TAXI',realtor:'REAL ESTATE',factory:'FACTORY',green:'GREEN SPACE'};
                      return <g key={'nexora-placed-block-'+(c+1)} className={'nexora-placed-block block-'+(c+1)}>
                        {plans[r][c].map((type,sector)=>({type,sector})).sort((a,b)=>(a.type==='townhall'?1:0)-(b.type==='townhall'?1:0)).map(({type,sector})=>{
                          const isTownHall=type==='townhall';
                          const px=isTownHall?x+75:x+12+(sector%2)*146;
                          const py=isTownHall?y+89:y+12+Math.floor(sector/2)*190;
                          if(type==='empty')return null;
                          return <g key={'lot-'+sector} className={'nexora-placed-lot lot-'+type} transform={'translate('+px+' '+py+')'+(isTownHall?' scale(1.25)':'')}>
                            <ellipse cx="65" cy="151" rx="54" ry="10" fill="#17231b" opacity=".32"/>
                            {(()=>{const seed=(r*13+c*7+sector*3)%4;const carColors=['#e5a13c','#3e9bc0','#c85a54','#8b70b8'];return <g className={'lot-amenities amenity-seed-'+seed}>
                              <g className="amenity-garden" transform={'translate('+(3+(seed*3)%10)+' 164)'}>
                                <ellipse cx="9" cy="22" rx="10" ry="3" fill="#263c28" opacity=".35"/>
                                <path d="M1 21L4 16H15L18 21Z" fill="#b68b61" stroke="#f1d5a5" strokeWidth="1.2"/>
                                <path d="M3 17L6 13H14L17 17Z" fill="#5b9c49"/>
                                <path d="M9 17V8" stroke="#795333" strokeWidth="2.2"/>
                                <MapTree x={9} y={7} variant={seed%3} scale={0.34}/>
                              </g>
                              <g className="amenity-parking" transform={'translate('+(26+(seed*5)%14)+' 170)'}>
                                <path d="M0 1L25 1L25 15L0 15Z" fill="#d8d1b9" opacity=".65" stroke="#fff1d2" strokeWidth="1" strokeDasharray="3 2"/>
                                <path d="M3 10L7 5H19L23 10V14H3Z" fill={carColors[seed]} stroke="#35434a" strokeWidth="1.1"/>
                                <path d="M8 5L11 2H17L20 5Z" fill="#b9e0e7" stroke="#43575d" strokeWidth=".8"/>
                                <path d="M11 3V6M17 3V6" stroke="#e9f4ed" strokeWidth=".7"/>
                                <circle cx="8" cy="14" r="2" fill="#263139"/><circle cx="19" cy="14" r="2" fill="#263139"/>
                                <path d="M5 10H21" stroke="#fff0cb" strokeWidth=".7" opacity=".8"/>
                              </g>
                              <g className="amenity-city-detail" transform={'translate('+(101-(seed*3)%9)+' 163)'}>
                                <ellipse cx="8" cy="25" rx="7" ry="2.5" fill="#263c28" opacity=".35"/>
                                <path d="M8 24V4" stroke="#4d5960" strokeWidth="2.2"/>
                                <path d="M8 5L14 2" stroke="#4d5960" strokeWidth="1.8"/>
                                <path d="M12 1Q17 -1 18 3L17 7H11Z" fill="#f3c86b" stroke="#fff0bc" strokeWidth="1"/>
                                <path className="amenity-lamp-glow" d="M11 7Q18 9 20 17Q14 14 9 17Z" fill="#ffe49a" opacity=".32"/>
                                <path d="M3 24H13" stroke="#b6a47e" strokeWidth="2"/>
                              </g>
                              <g className="amenity-leisure" transform={'translate('+(70+(seed*4)%12)+' 170)'}>
                                <ellipse cx="12" cy="15" rx="12" ry="3.5" fill="#263c28" opacity=".3"/>
                                <ellipse cx="12" cy="11" rx="10" ry="5.5" fill="#c6d6c5" stroke="#f6e8c8" strokeWidth="1.3"/>
                                <ellipse cx="12" cy="10" rx="7.5" ry="3.7" fill="#36a9cf" stroke="#e3f5ef" strokeWidth=".9"/>
                                <path className="amenity-water" d="M12 9Q9 4 12 1Q15 5 12 9Z" fill="#9cecff" stroke="#e5fbff" strokeWidth=".8"/>
                                <path d="M12 9L9 5M12 9L15 5" stroke="#d7f8ff" strokeWidth=".8"/>
                                <circle cx="12" cy="10" r="1.4" fill="#efffff"/>
                              </g>
                              <g className="amenity-bench" transform={'translate('+(45+(seed*7)%18)+' 179)'}>
                                <path d="M0 2H17V6H0Z" fill="#a96c3e" stroke="#f0c58a" strokeWidth=".8"/>
                                <path d="M2 6V10M15 6V10" stroke="#555b50" strokeWidth="1.2"/>
                                <path d="M1 1L1 -1H16V1" fill="none" stroke="#e2b27a" strokeWidth="1"/>
                              </g>
                            </g>})()}

                            {(type==='home'||type==='largeHome')&&<g className={'residential-3d residential-3d-v'+((r*7+c*3+sector)%4)} transform="translate(0 0)">
                              {(()=>{
                                const v=(r*7+c*3+sector)%4;
                                const floors=type==='largeHome'?6:4;
                                const p=[
                                  {front:'#f1eee7',side:'#9ca7a7',trim:'#ffffff',accent:'#c98755',glass:'#3986a0',roof:'#4b5861',shadow:'#27343b'},
                                  {front:'#e8e4d8',side:'#b9a47f',trim:'#fff1d8',accent:'#d7b477',glass:'#287f9e',roof:'#66727a',shadow:'#33424a'},
                                  {front:'#d9c0a1',side:'#a87955',trim:'#f5dfbd',accent:'#e39a50',glass:'#347f9b',roof:'#57545a',shadow:'#392f2c'},
                                  {front:'#eef0ed',side:'#7c8b91',trim:'#ffffff',accent:'#4d5964',glass:'#247c9f',roof:'#39434d',shadow:'#222d38'}
                                ][v];
                                const floorYs=Array.from({length:floors},(_,i)=>105-i*15);
                                return <g className="residential-architecture">
                                  <ellipse cx="65" cy="151" rx="60" ry="12" fill="#15231c" opacity=".32"/>
                                  <path d="M1 139L29 119L128 119L99 164L1 164Z" fill="#b9aa89" stroke="#f6ead3" strokeWidth="2.2"/>
                                  <path d="M5 139L29 122L124 122L97 158L5 158Z" fill="#6a9852" stroke="#d6e5ad" strokeWidth="1.5"/>
                                  <path d="M8 138L29 124L119 124L96 153L8 153Z" fill="#8bbd61" opacity=".75"/>
                                  <path d="M18 54L91 54L113 38L113 128L91 145L18 145Z" fill={p.side} stroke="#5d6665" strokeWidth="1.8"/>
                                  <path d="M18 54L91 54L91 145L18 145Z" fill={p.front} stroke="#737b78" strokeWidth="1.8"/>
                                  <path d="M91 54L113 38V128L91 145Z" fill={p.side} stroke="#5b6566" strokeWidth="1.8"/>
                                  <path d="M14 54L40 30L119 37L91 61Z" fill={p.roof} stroke="#d6cbb9" strokeWidth="2"/>
                                  <path d="M18 52L42 34L113 40L91 58Z" fill="#6d777b" stroke={p.trim} strokeWidth="1.5"/>
                                  <path d="M18 54L91 54L91 61L18 61Z" fill={p.trim}/>
                                  <path d="M91 54L113 38V45L91 61Z" fill="#e7e5dc"/>
                                  {floorYs.map((fy,i)=><g key={'res-floor-detail-'+i}>
                                    <path d={'M18 '+(fy+14)+'H91'} stroke={p.accent} strokeWidth="2.2"/>
                                    <path d={'M91 '+(fy+14)+'L113 '+(fy-2)} stroke="#f4e7d2" strokeWidth="1.5"/>
                                    {Array.from({length:3},(_,j)=><g key={'res-window-'+i+'-'+j}>
                                      <rect x={24+j*21} y={fy} width="14" height="11" rx="1.2" fill={p.glass} stroke={p.trim} strokeWidth="1.8"/>
                                      <path d={'M'+(31+j*21)+' '+fy+'v11'} stroke="#bce5e9" strokeWidth="1.2" opacity=".9"/>
                                      <path d={'M'+(24+j*21)+' '+(fy+10)+'h14'} stroke={p.shadow} strokeWidth="1"/>
                                      <path d={'M'+(94+j*5)+' '+(fy-1-j*3)+'l7 -5v10l-7 5z'} fill={p.glass} stroke={p.trim} strokeWidth="1"/>
                                    </g>)}
                                    <path d={'M20 '+(fy+13)+'H91'} stroke="#f7f0e5" strokeWidth="1.3"/>
                                    {v!==1&&<g>
                                      <path d={'M21 '+(fy+1)+'H43V'+(fy+5)+'H21Z'} fill="#d8e2df" stroke="#65777b" strokeWidth="1"/>
                                      <path d={'M21 '+(fy+5)+'V'+(fy+9)+'M43 '+(fy+5)+'V'+(fy+9)+'M21 '+(fy+9)+'H43'} stroke={p.trim} strokeWidth="1.4"/>
                                      <path d={'M25 '+(fy+3)+'h14'} stroke="#a9d8db" strokeWidth="1"/>
                                      <path d={'M23 '+(fy+1)+'q8 -5 18 0'} fill="none" stroke="#f4f4e9" strokeWidth="1.4"/>
                                      <path d={'M27 '+(fy+1)+'v-3h10v3'} fill="none" stroke="#5e7d62" strokeWidth="1"/>
                                    </g>}
                                  </g>)}
                                  {v===1&&<g>
                                    <path d="M17 58Q53 42 91 58V65Q53 49 17 65Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 73Q53 57 91 73V78Q53 62 18 78Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 88Q53 72 91 88V93Q53 77 18 93Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 103Q53 87 91 103V108Q53 92 18 108Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                  </g>}
                                  {v!==1&&floorYs.slice(0,Math.min(floors,5)).map((fy,i)=><g key={'res-balcony-'+i}>
                                    <path d={'M20 '+(fy+12)+'H46V'+(fy+17)+'H20Z'} fill="#e7e5dc" stroke="#87918c" strokeWidth="1"/>
                                    <path d={'M20 '+(fy+12)+'v-5h26v5M25 '+(fy+7)+'v5M32 '+(fy+7)+'v5M39 '+(fy+7)+'v5'} fill="none" stroke="#f7f6ed" strokeWidth="1.3"/>
                                    <path d={'M23 '+(fy+6)+'q5 -7 10 0'} fill="none" stroke="#5b9650" strokeWidth="2.5"/>
                                    <circle cx="27" cy={fy+5} r="2.2" fill="#6db64d"/>
                                  </g>)}
                                  {v===0&&<g>
                                    <path d="M48 30V17H76V30" fill="#c9824e" stroke="#f0d7b5" strokeWidth="2"/>
                                    <path d="M44 18H80V23H44Z" fill="#f3e5d0"/>
                                    <path d="M50 18V13H74V18" fill="none" stroke="#9e6843" strokeWidth="2"/>
                                    <path d="M97 30l13 -9v7l-13 9Z" fill="#b5c3c0"/>
                                  </g>}
                                  {v===2&&<g>
                                    <path d="M17 51L42 25L119 33L91 58Z" fill="#e4b77d" stroke="#fff0d6" strokeWidth="2"/>
                                    <path d="M44 29L91 33L91 39L44 35Z" fill="#a96e42"/>
                                    <path d="M49 29V45M58 30V46M67 31V47" stroke="#f6dfbd" strokeWidth="2"/>
                                  </g>}
                                  {v===3&&<g>
                                    <path d="M29 36H76V48H29Z" fill="#3c4a56" stroke="#c7d0cf" strokeWidth="1.5"/>
                                    <path d="M34 36V23H72V36" fill="none" stroke="#e6c58e" strokeWidth="3"/>
                                    <path d="M35 23H71" stroke="#f7e3b8" strokeWidth="3"/>
                                    <path d="M96 35L109 26V38L96 47Z" fill="#43525b"/>
                                  </g>}
                                  <path d="M45 145V123Q45 116 53 116H67Q75 116 75 123V145Z" fill="#4a6672" stroke="#f3e4cb" strokeWidth="2"/>
                                  <path d="M52 121H68V145H52Z" fill="#8bc3cb" stroke="#dcebe3" strokeWidth="1.2"/>
                                  <path d="M60 121V145" stroke="#d8eeee" strokeWidth="1.2"/>
                                  <path d="M40 145H81" stroke="#f7ebd5" strokeWidth="3"/>
                                  <path d="M17 146L92 146L114 130" fill="none" stroke="#f4e8d2" strokeWidth="2.5"/>
                                  <path d="M18 149L91 149L107 137" fill="none" stroke="#8c9b8a" strokeWidth="1.5"/>
                                  {[[12,133],[108,132],[24,153],[96,154],[9,91],[115,87]].map(([tx,ty],i)=><g key={'res-landscape-'+i}>
                                    <ellipse cx={tx+2} cy={ty+5} rx="8" ry="3.5" fill="#28442c" opacity=".35"/>
                                    <circle cx={tx} cy={ty} r={i<2?8:5.5} fill={i%2?'#3e8b42':'#62a94d'} stroke="#b8d78a" strokeWidth="1.3"/>
                                    <circle cx={tx-2} cy={ty-2} r={i<2?3:2} fill="#8ecf5b"/>
                                  </g>)}
                                  <g transform="translate(7 143)">
                                    <path d="M0 0L9 -7H27L34 0V8H0Z" fill={v===2?'#d9a14d':'#3e8bb2'} stroke="#35474b" strokeWidth="1"/>
                                    <path d="M9 -7L14 -12H24L27 -7Z" fill="#b7dce5" stroke="#35474b" strokeWidth="1"/>
                                    <circle cx="8" cy="8" r="3" fill="#273137"/><circle cx="27" cy="8" r="3" fill="#273137"/>
                                  </g>
                                  <g transform="translate(83 151)">
                                    <rect x="0" y="-7" width="17" height="6" rx="2" fill="#e7d6b7" stroke="#8b806d" strokeWidth="1"/>
                                    <path d="M3 -8V-12M14 -8V-12" stroke="#765c43" strokeWidth="1.2"/>
                                  </g>
                                  <path d="M13 136L13 123M117 129L117 116" stroke="#6c5844" strokeWidth="2"/>
                                  <circle cx="13" cy="121" r="3.5" fill="#5c9b4a" stroke="#c1d99a" strokeWidth="1"/>
                                  <circle cx="117" cy="114" r="3.5" fill="#5c9b4a" stroke="#c1d99a" strokeWidth="1"/>
                                </g>;
                              })()}
                            </g>}{type==='shop'&&<g className="city-store-3d">
                              <path d="M3 141L29 121H119L94 158H3Z" fill="#9b8c76" stroke="#e5d7c0" strokeWidth="2"/>
                              <path d="M8 135L31 120H116L94 143H8Z" fill="#6d9858"/>
                              <path d="M15 76H92V137H15Z" fill="#d9b995" stroke="#776657" strokeWidth="2"/>
                              <path d="M92 76L115 59V121L92 137Z" fill="#a77c62" stroke="#776657" strokeWidth="2"/>
                              <path d="M8 76L34 49H115L92 76Z" fill="#f0dfc8" stroke="#877565" strokeWidth="2"/>
                              <path d="M15 87H92V94H15Z" fill="#287e9d"/>
                              <path d="M15 115H92V122H15Z" fill="#bd7144"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#246b8d"/>
                              <path d="M92 115L115 98V106L92 122Z" fill="#a85f3a"/>
                              {Array.from({length:3},(_,i)=><g key={'store-upper-window-'+i}>
                                <rect x={22+i*22} y="98" width="15" height="14" fill="#73b9ca" stroke="#f4e6d3" strokeWidth="2"/>
                                <path d={'M'+(29+i*22)+' 98V112'} stroke="#d9eeee" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M98 97L111 87V112L98 122Z" fill="#70b6c8" stroke="#f1e4d1" strokeWidth="1.5"/>
                              <path d="M19 76L34 57H96V76Z" fill="#e9d4b8" stroke="#9c8265" strokeWidth="2"/>
                              <path d="M17 82H91L100 91V105H17Z" fill="#e9a43e" stroke="#986c3b" strokeWidth="2"/>
                              {Array.from({length:6},(_,i)=><path key={'store-awning-stripe-'+i} d={'M'+(19+i*13)+' 83V104'} stroke={i%2?'#fff0d7':'#d94c37'} strokeWidth="7"/> )}
                              <path d="M17 104H100" stroke="#f5e5c9" strokeWidth="3"/>
                              <rect x="24" y="107" width="24" height="30" fill="#4d9eae" stroke="#f0e2ca" strokeWidth="2"/>
                              <rect x="53" y="107" width="33" height="30" fill="#66b6c5" stroke="#f0e2ca" strokeWidth="2"/>
                              <path d="M36 107V137M69 107V137" stroke="#d9eeee" strokeWidth="1.5"/>
                              <path d="M53 107H86" stroke="#d9eeee" strokeWidth="1.5"/>
                              <rect x="34" y="58" width="46" height="13" rx="2" fill="#276f98" stroke="#e9c16b" strokeWidth="1.5"/>
                              <text x="57" y="67" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff4d7">STORE</text>
                              <path d="M99 100L111 91V119L99 128Z" fill="#347d9b" stroke="#e8ddca" strokeWidth="1.5"/>
                              <rect x="102" y="106" width="7" height="15" fill="#d9b87b"/>
                              <path d="M27 21L44 11H102L86 21Z" fill="#3c4650" stroke="#e8d9c2" strokeWidth="2"/>
                              <path d="M29 20V43M88 20V43" stroke="#46525b" strokeWidth="2"/>
                              <path d="M38 20L51 13L64 20L51 27Z" fill="#2b78b7" stroke="#d8e6e5" strokeWidth="1.5"/>
                              <path d="M42 19L51 15L60 19L51 24Z" fill="#8fc8e1"/>
                              <rect x="68" y="12" width="17" height="9" rx="2" fill="#737e83" stroke="#e4d9c8" strokeWidth="1.5"/>
                              <circle cx="76.5" cy="16.5" r="3" fill="#3c474c"/>
                              <path d="M8 143H98" stroke="#f2e7d2" strokeWidth="3"/>
                              {[[12,125],[108,126],[20,145],[101,145],[8,94],[113,91]].map(([tx,ty],i)=><g key={'store-landscape-'+i}>
                                <circle cx={tx} cy={ty+4} r={i<2?8:6} fill="#355b38" opacity=".35"/>
                                <circle cx={tx} cy={ty} r={i<2?8:6} fill={i%2?'#4d8847':'#659b50'} stroke="#b1ce88" strokeWidth="1.3"/>
                              </g>)}
                              <g transform="translate(9 145) scale(.34)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#278ac2" stroke="#4c5a5d" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#4c5a5d" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(77 145) scale(.34)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e5a044" stroke="#4c5a5d" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#4c5a5d" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                            </g>}{type==='gunshop'&&<g className="gun-shop-3d-reference">
                              <path d="M3 143L28 119L119 119L96 160L3 160Z" fill="#9aa78b" stroke="#e5d7bd" strokeWidth="2"/>
                              <path d="M8 139L29 119L116 119L94 151L8 151Z" fill="#668b50"/>
                              <path d="M14 137L33 119L112 119L93 143L14 143Z" fill="#414b54" stroke="#d8cbb2" strokeWidth="2"/>
                              <path d="M21 76H91V139H21Z" fill="#d8d2c5" stroke="#746f69" strokeWidth="2"/>
                              <path d="M91 76L113 61V124L91 139Z" fill="#858b91" stroke="#555f68" strokeWidth="2"/>
                              <path d="M14 76L38 51H113L91 76Z" fill="#e9e2d4" stroke="#707981" strokeWidth="2"/>
                              <path d="M21 82H91V89H21Z" fill="#c93437"/>
                              <path d="M91 82L113 67V74L91 89Z" fill="#a92631"/>
                              <path d="M21 103H91V108H21Z" fill="#c93437"/>
                              <path d="M91 103L113 88V94L91 108Z" fill="#a92631"/>
                              {Array.from({length:5},(_,i)=><g key={'gun-shop-window-'+i}>
                                <rect x={27+i*13} y="91" width="10" height="10" rx="1" fill="#438ba5" stroke="#e5e5dc" strokeWidth="1.5"/>
                                <path d={'M'+(32+i*13)+' 91V101'} stroke="#bce3e8" strokeWidth="1"/>
                              </g>)}
                              <path d="M95 91L107 82V101L95 110Z" fill="#4a8ba0" stroke="#dce4dc" strokeWidth="1.5"/>
                              <path d="M34 111H78V139H34Z" fill="#28536a" stroke="#e8dfca" strokeWidth="2"/>
                              <path d="M56 111V139M34 125H78" stroke="#8dc4d0" strokeWidth="1.5"/>
                              <path d="M17 76L38 51H113V58H38L17 83Z" fill="#d8cdb8" stroke="#7d7770" strokeWidth="1.5"/>
                              <path d="M27 67L45 49H103L91 67Z" fill="#333e4b" stroke="#b8c2c7" strokeWidth="2"/>
                              <path d="M34 64L49 53H99L87 64Z" fill="#253544"/>
                              <path d="M43 61L51 54H86L92 59L85 63H57L52 67L45 66Z" fill="#dce5e7" stroke="#83929a" strokeWidth="1.2"/>
                              <path d="M58 56L66 56L69 60L64 63L58 61Z" fill="#a9b8bd"/>
                              <circle cx="92" cy="58" r="6" fill="none" stroke="#dc4a3e" strokeWidth="2"/>
                              <path d="M92 49V54M92 62V67M83 58H88M96 58H101" stroke="#dc4a3e" strokeWidth="1.5"/>
                              <rect x="42" y="37" width="57" height="17" rx="2" fill="#263544" stroke="#bfc7c8" strokeWidth="2"/>
                              <path d="M45 40H96V51H45Z" fill="#354a5b"/>
                              <text x="70" y="49" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fff3df">GUN SHOP</text>
                              <path d="M29 79H96V85H29Z" fill="#f0e5d0"/>
                              <path d="M31 85H94V92H31Z" fill="#c83437"/>
                              {Array.from({length:6},(_,i)=><path key={'gun-awning-stripe-'+i} d={'M'+(32+i*10)+' 85v7'} stroke="#fff0d8" strokeWidth="4"/> )}
                              <path d="M3 115L24 96L48 96L27 115Z" fill="#7e8a91" stroke="#d2d7d4" strokeWidth="2"/>
                              <path d="M7 113L27 98L45 98L25 113Z" fill="#53616a"/>
                              <path d="M5 116L5 143M47 100V129M5 143L47 129" fill="none" stroke="#303e49" strokeWidth="2"/>
                              {[[12,121],[21,114],[34,112],[41,119]].map(([x,y],i)=><g key={'gun-yard-crate-'+i}>
                                <rect x={x} y={y} width="8" height="7" rx="1" fill={i%2?'#687c58':'#8c9566'} stroke="#35463b" strokeWidth="1"/>
                                <path d={'M'+x+' '+(y+3)+'h8'} stroke="#c5c39a" strokeWidth="1"/>
                              </g>)}
                              <rect x="97" y="124" width="12" height="9" rx="1" fill="#5c6b70" stroke="#c4c7bc" strokeWidth="1"/>
                              <path d="M99 124V133M105 124V133" stroke="#d5d4c7" strokeWidth="1"/>
                              {[[12,148],[109,143],[16,91],[115,99]].map(([x,y],i)=><g key={'gun-shop-shrub-'+i}>
                                <ellipse cx={x} cy={y+4} rx="7" ry="3" fill="#263d2c" opacity=".35"/>
                                <circle cx={x} cy={y} r="5" fill={i%2?'#4c8c42':'#65a34d'} stroke="#b6ce8b" strokeWidth="1"/>
                              </g>)}
                              <path d="M2 153H95" stroke="#eee3cc" strokeWidth="3"/>
                              <path d="M8 158L24 146L30 149L15 161Z" fill="#d9c7a4"/>
                              <path d="M80 145L96 134L102 137L87 150Z" fill="#d9c7a4"/>
                            </g>}
                            {type==='hospital'&&<g className="hospital-3d-reference">
                              <path d="M3 139L29 119H119L94 158H3Z" fill="#9caa88" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 132L31 119H116L94 139Z" fill="#6f985d"/>
                              <path d="M15 130L33 119L112 119L94 132Z" fill="#d8d5c9"/>
                              <path d="M20 78H91V139H20Z" fill="#e9eeee" stroke="#8a9b9e" strokeWidth="2"/>
                              <path d="M91 78L113 62V124L91 139Z" fill="#b9c9c9" stroke="#7f9699" strokeWidth="2"/>
                              <path d="M13 78L37 53H113L91 78Z" fill="#f3f4ef" stroke="#87999b" strokeWidth="2"/>
                              <path d="M20 89H91V98H20Z" fill="#53b9b8"/>
                              <path d="M20 117H91V125H20Z" fill="#55b9b7"/>
                              <path d="M91 89L113 73V82L91 98Z" fill="#3c9f9e"/>
                              <path d="M91 117L113 101V109L91 125Z" fill="#3c9f9e"/>
                              {Array.from({length:3},(_,i)=><g key={'hospital-front-window-'+i}>
                                <rect x={27+i*21} y="101" width="14" height="13" rx="1" fill="#76b9c8" stroke="#f4f4ed" strokeWidth="2"/>
                                <path d={'M'+(34+i*21)+' 101V114'} stroke="#d7e9e7" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M96 94L108 85V113L96 122Z" fill="#6faebb" stroke="#e5eeea" strokeWidth="1.5"/>
                              <path d="M35 126H77V139H35Z" fill="#5c7880" stroke="#f0f0e9" strokeWidth="2"/>
                              <path d="M56 126V139" stroke="#d6e5df" strokeWidth="2"/>
                              <path d="M35 53L55 34H96L113 53Z" fill="#dce4e1" stroke="#87999b" strokeWidth="2"/>
                              <path d="M35 53H113V60H35Z" fill="#c73d3b"/>
                              <path d="M35 60H113V65H35Z" fill="#f5f2e9"/>
                              <rect x="52" y="38" width="20" height="27" rx="2" fill="#f7f5ee" stroke="#c8d0cb" strokeWidth="1.5"/>
                              <path d="M60 42H65V49H72V54H65V61H60V54H53V49H60Z" fill="#d83f3c"/>
                              <rect x="43" y="67" width="58" height="8" rx="2" fill="#f8f2e8" stroke="#b6c3be" strokeWidth="1"/>
                              <text x="72" y="73" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#bd3937">MEDICAL CENTER</text>
                              <path d="M28 34L47 18H93L111 34Z" fill="#7b8587" stroke="#4d5b5e" strokeWidth="2"/>
                              <path d="M33 31L49 20H90L105 31Z" fill="#374c4d"/>
                              <path d="M39 30H98" stroke="#c7d0ca" strokeWidth="2"/>
                              <path d="M44 17L52 11H89L98 17" fill="none" stroke="#677477" strokeWidth="2"/>
                              <path d="M23 29L44 14H91L108 27" fill="none" stroke="#aab4ae" strokeWidth="2"/>
                              <path d="M42 25L54 16H83L95 25Z" fill="#426d65" stroke="#dfe7df" strokeWidth="1.5"/>
                              <circle cx="69" cy="21" r="8" fill="#f4f3e9" stroke="#d1d7cd" strokeWidth="1.5"/>
                              <path d="M66 16H72V19H75V23H72V26H66V23H63V19H66Z" fill="#d8403c"/>
                              <path d="M18 139H99" stroke="#e8e1ca" strokeWidth="3"/>
                              <path d="M10 119L18 112L24 118L18 126Z" fill="#4d8050"/>
                              <circle cx="17" cy="112" r="8" fill="#4e854a" stroke="#a8c77d" strokeWidth="1.5"/>
                              <path d="M102 129L111 121L118 127L111 135Z" fill="#4d8050"/>
                              <circle cx="110" cy="120" r="8" fill="#578c4e" stroke="#a8c77d" strokeWidth="1.5"/>
                              <g transform="translate(82 137) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#f5f4ed" stroke="#718186" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#dce8e7" stroke="#718186" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -18H41V-14H45V-10H41V-6H36V-10H32V-14H36Z" fill="#d93e3a"/>
                                <circle cx="18" cy="17" r="7" fill="#354248"/><circle cx="65" cy="17" r="7" fill="#354248"/>
                              </g>
                            </g>}
                            {type==='police'&&<g className="police-building-3d">
                              <path d="M3 139L28 119H119L94 158H3Z" fill="#a8ad9b" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 132L31 119H115L94 141H9Z" fill="#6e925c"/>
                              <path d="M14 128L31 117H111L94 132Z" fill="#d6d6ca"/>
                              <path d="M17 76H92V137H17Z" fill="#d9dedb" stroke="#77858a" strokeWidth="2"/>
                              <path d="M92 76L115 59V121L92 137Z" fill="#9eaaa9" stroke="#6d7d82" strokeWidth="2"/>
                              <path d="M10 76L35 51H115L92 76Z" fill="#e6e8e1" stroke="#7b8889" strokeWidth="2"/>
                              <path d="M17 87H92V94H17Z" fill="#326ca5"/>
                              <path d="M17 117H92V124H17Z" fill="#326ca5"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#285a91"/>
                              <path d="M92 117L115 100V108L92 124Z" fill="#285a91"/>
                              {Array.from({length:3},(_,i)=><g key={'police-wing-window-'+i}>
                                <rect x={23+i*22} y="99" width="15" height="14" rx="1" fill="#6ca6bd" stroke="#f0eee5" strokeWidth="2"/>
                                <path d={'M'+(30+i*22)+' 99V113'} stroke="#d9e9e7" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M97 96L110 86V113L97 123Z" fill="#6da6b9" stroke="#e5eee7" strokeWidth="1.5"/>
                              <path d="M17 76L43 48H84L92 76Z" fill="#f0f0e9" stroke="#7d898a" strokeWidth="2"/>
                              <path d="M43 48H84V136H43Z" fill="#e6e8e3" stroke="#75858a" strokeWidth="2"/>
                              <path d="M43 48H84V59H43Z" fill="#2f67a1"/>
                              <rect x="47" y="69" width="33" height="24" rx="2" fill="#245b96" stroke="#e8e8df" strokeWidth="2"/>
                              <path d="M61 73L64 78L70 79L66 84L67 90L61 87L56 90L57 84L53 79L59 78Z" fill="#f0cf69" stroke="#c49d42" strokeWidth="1"/>
                              <text x="63.5" y="101" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#244f7b">POLICE</text>
                              <rect x="49" y="108" width="29" height="29" fill="#315c7b" stroke="#e4e9e1" strokeWidth="2"/>
                              <path d="M63.5 108V137" stroke="#d4e4e3" strokeWidth="1.5"/>
                              <path d="M34 51V32L65 32" fill="none" stroke="#7b8583" strokeWidth="3"/>
                              <path d="M34 32V9" stroke="#6e7775" strokeWidth="2.5"/>
                              <path d="M35 12L55 17L35 24Z" fill="#2865a3" stroke="#d9d6c6" strokeWidth="1"/>
                              <path d="M104 58L104 25L111 18L118 25L118 56" fill="#7e8581" stroke="#4d5657" strokeWidth="2"/>
                              <path d="M111 18V5M105 15H117M107 10H115" stroke="#a9b0a9" strokeWidth="2"/>
                              <circle cx="111" cy="5" r="2" fill="#e5e3d6"/>
                              <path d="M29 139H95" stroke="#f1e8d2" strokeWidth="3"/>
                              <path d="M8 121L17 113L25 119L17 127Z" fill="#477a48"/>
                              <circle cx="16" cy="113" r="8" fill="#4d8548" stroke="#a8c77d" strokeWidth="1.5"/>
                              <path d="M101 132L111 124L119 130L111 138Z" fill="#477a48"/>
                              <circle cx="111" cy="124" r="8" fill="#568b4e" stroke="#a8c77d" strokeWidth="1.5"/>
                              <g transform="translate(7 143) scale(.38)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e9ece8" stroke="#59666a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b9d1d6" stroke="#59666a" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -18H41V-14H45V-10H41V-6H36V-10H32V-14H36Z" fill="#d93e3a"/>
                                <path d="M36 -24H45" stroke="#d33d3b" strokeWidth="4"/>
                                <circle cx="18" cy="17" r="7" fill="#354248"/><circle cx="65" cy="17" r="7" fill="#354248"/>
                              </g>
                              <g transform="translate(80 143) scale(.38)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#26394a" stroke="#59666a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8c8d4" stroke="#59666a" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -24H45" stroke="#e9eeee" strokeWidth="4"/>
                                <circle cx="18" cy="17" r="7" fill="#222b30"/><circle cx="65" cy="17" r="7" fill="#222b30"/>
                              </g>
                            </g>}
                            {type==='bank'&&<g className="city-bank-3d">
                              <path d="M2 143L29 121H119L94 160H2Z" fill="#a8b47b" stroke="#e6d9bd" strokeWidth="2"/>
                              <path d="M8 135L31 119H114L92 145H8Z" fill="#d9d0b9"/>
                              <path d="M17 77H93V139H17Z" fill="#d7c6a9" stroke="#766b68" strokeWidth="2"/>
                              <path d="M93 77L116 60V123L93 139Z" fill="#9d8b83" stroke="#665f65" strokeWidth="2"/>
                              <path d="M8 77L35 49H116L93 77Z" fill="#f2e3c9" stroke="#86796e" strokeWidth="2"/>
                              <path d="M12 72L35 47H117L95 73Z" fill="#293d59" stroke="#d6b36a" strokeWidth="4"/>
                              <path d="M15 78H95V86H15Z" fill="#e3ae3f"/>
                              <path d="M95 78L117 62V70L95 86Z" fill="#c58b32"/>
                              <path d="M17 89H93V96H17Z" fill="#294968"/>
                              <path d="M17 96H93V119H17Z" fill="#4d9db5" stroke="#f1e4ce" strokeWidth="2"/>
                              {Array.from({length:3},(_,i)=><g key={'bank-window-'+i}>
                                <path d={'M'+(23+i*22)+' 97V118'} stroke="#d7eef0" strokeWidth="2"/>
                                <path d={'M'+(25+i*22)+' 99L'+(38+i*22)+' 99'} stroke="#a9d8e0" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M93 96L116 80V103L93 119Z" fill="#315b78" stroke="#e6d8bf" strokeWidth="2"/>
                              <path d="M24 79L35 63H95V79Z" fill="#d9c6a6"/>
                              <path d="M17 82H96V93H17Z" fill="#d79b32" stroke="#775c36" strokeWidth="2"/>
                              <rect x="21" y="83" width="70" height="19" rx="2" fill="#263e5c" stroke="#e9b64c" strokeWidth="3"/>
                              <text x="56" y="97" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#ffd66b">BANK</text>
                              <path d="M27 104H36V137H27Z" fill="#e8d4b0" stroke="#9e8665" strokeWidth="1.5"/>
                              <path d="M77 104H86V137H77Z" fill="#e8d4b0" stroke="#9e8665" strokeWidth="1.5"/>
                              <path d="M24 103H39M74 103H89" stroke="#f5d99e" strokeWidth="4"/>
                              <rect x="45" y="113" width="23" height="26" rx="10" fill="#5bb2c4" stroke="#f4e5ce" strokeWidth="3"/>
                              <path d="M56.5 114V138" stroke="#d5f0ec" strokeWidth="1.5"/>
                              <path d="M41 139L71 139L78 148H34Z" fill="#d8c6a9" stroke="#8e7c68" strokeWidth="2"/>
                              <path d="M30 147H82" stroke="#f4e4c9" strokeWidth="3"/>
                              <path d="M101 104L114 95V124L101 133Z" fill="#303e55" stroke="#d2b16a" strokeWidth="2"/>
                              <circle cx="107.5" cy="113" r="8" fill="#182b42" stroke="#d4b36d" strokeWidth="2"/>
                              <circle cx="107.5" cy="113" r="4" fill="none" stroke="#d4b36d" strokeWidth="1.5"/>
                              <path d="M105 113H110M107.5 110V116" stroke="#d4b36d" strokeWidth="1.2"/>
                              <circle cx="56" cy="43" r="17" fill="#d99a25" stroke="#ffe18a" strokeWidth="3"/>
                              <circle cx="56" cy="43" r="12" fill="#f3bd42" stroke="#9b6821" strokeWidth="1.5"/>
                              <text x="56" y="51" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#80521b">$</text>
                              <path d="M39 42L39 26M73 42V25" stroke="#d8b36b" strokeWidth="3"/>
                              <path d="M39 26L28 21L39 16Z" fill="#315c91" stroke="#d9c38b" strokeWidth="1"/>
                              <path d="M73 25L84 20L73 15Z" fill="#315c91" stroke="#d9c38b" strokeWidth="1"/>
                              <path d="M25 21L37 26" stroke="#f2f0e5" strokeWidth="1.5"/>
                              <rect x="18" y="121" width="12" height="19" rx="2" fill="#2778a0" stroke="#e4d5bb" strokeWidth="1.5"/>
                              <rect x="20" y="124" width="8" height="6" fill="#9fd1d7"/>
                              <path d="M21 133H27M21 136H27" stroke="#e5c76d" strokeWidth="1.5"/>
                              <rect x="92" y="125" width="12" height="17" rx="2" fill="#2778a0" stroke="#e4d5bb" strokeWidth="1.5"/>
                              <rect x="94" y="128" width="8" height="5" fill="#9fd1d7"/>
                              {[[10,130],[111,132],[15,151],[103,151],[5,91],[119,91]].map(([tx,ty],i)=><g key={'bank-landscape-'+i}>
                                <circle cx={tx} cy={ty+4} r={i<2?8:6} fill="#345a37" opacity=".35"/>
                                <circle cx={tx} cy={ty} r={i<2?9:6} fill={i%2?'#4b8245':'#65964d'} stroke="#b3cb83" strokeWidth="1.3"/>
                              </g>)}
                            </g>}
                            {type==='court'&&<g className="courthouse-classical-3d">
                              <path d="M2 142L28 119H111L128 143L98 165H20Z" fill="#b9b1a0" stroke="#e8ddc8" strokeWidth="2"/>
                              <path d="M9 140L31 123H108L120 141L96 158H25Z" fill="#d8cbb1" stroke="#9e927e" strokeWidth="1.5"/>
                              <path d="M19 127L38 110H99L116 128L96 145H34Z" fill="#eee2c9" stroke="#b8a88d" strokeWidth="2"/>
                              <path d="M29 79L91 79L108 65V121L91 137H29Z" fill="#d8c5a6" stroke="#8e806e" strokeWidth="2"/>
                              <path d="M91 79L108 65V119L91 137Z" fill="#b39f83" stroke="#8e806e" strokeWidth="1.5"/>
                              <path d="M19 81L59 53L101 81Z" fill="#e9d8b8" stroke="#9f8d72" strokeWidth="2"/>
                              <path d="M24 78L59 56L96 78" fill="none" stroke="#fff0d4" strokeWidth="3"/>
                              <path d="M28 80H91V88H28Z" fill="#b9a17f" stroke="#8f7a60" strokeWidth="1.5"/>
                              <path d="M36 83H84L94 91H26Z" fill="#e7d5b3" stroke="#a18d6f" strokeWidth="1.5"/>
                              <path d="M35 86L87 86L87 95L35 95Z" fill="#b99f7b"/>
                              <path d="M29 94H92V132H29Z" fill="#ddc9a8" stroke="#a38f70" strokeWidth="1.5"/>
                              {Array.from({length:5},(_,i)=><g key={'court-window-'+i}>
                                <path d={'M'+(33+i*12)+' 99h7v17h-7z'} fill="#315b83" stroke="#f0dfc1" strokeWidth="1.4"/>
                                <path d={'M'+(36.5+i*12)+' 99v17'} stroke="#a8d7e8" strokeWidth="1"/>
                                <path d={'M'+(32+i*12)+' 98h9'} stroke="#f7e9d0" strokeWidth="2"/>
                              </g>)}
                              <path d="M22 79H98" stroke="#f8e9ca" strokeWidth="5"/>
                              <path d="M27 89H96" stroke="#9f8a6c" strokeWidth="2"/>
                              <path d="M24 94L100 94" stroke="#f6e8cd" strokeWidth="3"/>
                              <path d="M32 91H39V133H32ZM47 91H54V133H47ZM63 91H70V133H63ZM78 91H85V133H78Z" fill="#f3e5c9" stroke="#9e8a6d" strokeWidth="1.5"/>
                              {Array.from({length:4},(_,i)=><path key={'court-column-cap-'+i} d={'M'+(30+i*15)+' 91h11l-2 4h-7z'} fill="#fff0d4" stroke="#9e8a6d" strokeWidth="1"/>)}
                              <path d="M54 109H65V137H54Z" fill="#5a4538" stroke="#e5d2b1" strokeWidth="2"/>
                              <path d="M56 112H63V135H56Z" fill="#806047"/>
                              <circle cx="61" cy="123" r="1" fill="#eacb78"/>
                              <path d="M26 133H91V139H26ZM22 139H96V145H22ZM17 145H101V151H17Z" fill="#e8d9bd" stroke="#a9977d" strokeWidth="1.2"/>
                              <path d="M36 71H83V77H36Z" fill="#24436b" stroke="#d7bd85" strokeWidth="1.5"/>
                              <path d="M53 72L59 66L66 72L59 78Z" fill="none" stroke="#f2d36e" strokeWidth="2"/>
                              <path d="M59 66V61M55 64H63" stroke="#f2d36e" strokeWidth="1.5"/>
                              <path d="M43 52Q43 30 60 27Q77 30 77 52Z" fill="#244b80" stroke="#d6b982" strokeWidth="3"/>
                              <path d="M48 50Q48 33 60 31Q72 33 72 50" fill="none" stroke="#7ea5d0" strokeWidth="2"/>
                              <path d="M60 28V13" stroke="#d8c18d" strokeWidth="3"/>
                              <path d="M60 13L74 17L60 22Z" fill="#315c91" stroke="#e5d1a2" strokeWidth="1"/>
                              <path d="M42 54H78" stroke="#f0dfbd" strokeWidth="4"/>
                              <path d="M45 55L40 61H80L75 55Z" fill="#c6ad83" stroke="#8f7c60" strokeWidth="1.5"/>
                              <path d="M12 128L12 105M111 126L111 102" stroke="#76543c" strokeWidth="3"/>
                              {[[12,104],[111,101]].map(([x,y],i)=><g key={'court-tree-'+i}>
                                <MapTree x={x} y={y-5} variant={i%3} scale={0.78}/>
                              </g>)}
                              {[[19,151],[107,149],[29,157],[97,157]].map(([x,y],i)=><g key={'court-shrub-'+i}>
                                <ellipse cx={x} cy={y} rx="6" ry="3.5" fill="#377b40"/>
                                <circle cx={x-2} cy={y-2} r="3" fill="#6bad52"/>
                                <circle cx={x+3} cy={y-2} r="3" fill="#4b9745"/>
                              </g>)}
                              <path d="M7 120V110M115 119V109" stroke="#4d4d52" strokeWidth="2"/>
                              <circle cx="7" cy="108" r="3" fill="#ffe5a0" stroke="#ad8a4d" strokeWidth="1"/>
                              <circle cx="115" cy="107" r="3" fill="#ffe5a0" stroke="#ad8a4d" strokeWidth="1"/>
                              <path d="M7 156L20 148M101 157L116 147" stroke="#f4e7cd" strokeWidth="2"/>
                            </g>}
                            {type==='townhall'&&<g>
                              <path d="M4 132L28 112H114L91 151H4Z" fill="#c5b58c"/>
                              <path d="M23 77H92V139H23Z" fill="#e4d9bd" stroke="#8d8068" strokeWidth="2"/>
                              <path d="M92 77L111 63V125L92 139Z" fill="#a9987d"/>
                              <path d="M14 78L58 50L102 78Z" fill="#c8b58f" stroke="#87765e" strokeWidth="2"/>
                              <path d="M43 53Q58 22 73 53Z" fill="#b8c9c1" stroke="#7b8d83" strokeWidth="2"/>
                              <path d="M58 22V12" stroke="#e8d9b4" strokeWidth="3"/>
                              {Array.from({length:4},(_,i)=><g key={'column-'+i}><rect x={31+i*16} y="86" width="6" height="49" fill="#f4ead3"/><path d={'M'+(28+i*16)+' 86h12'} stroke="#a99a7d" strokeWidth="4"/></g>)}
                              <rect x="52" y="116" width="15" height="23" fill="#7d6548"/>
                            </g>}
                            {(type==='park'||type==='green')&&<g className="full-green-park-3d">
                              {/* Raised park plinth: visible side faces create a stronger isometric footprint. */}
                              <path d="M1 7L64 1L129 7V179L64 185L1 179Z" fill="#294d31" stroke="#1b3827" strokeWidth="2"/>
                              <path d="M1 169L64 175L129 169V179L64 185L1 179Z" fill="#315d37"/>
                              <path d="M129 7V169L121 174V12Z" fill="#397341" opacity=".9"/>
                              <rect x="1" y="1" width="128" height="174" rx="7" fill="#4f9b42" stroke="#d7e5a5" strokeWidth="3"/>
                              <path d="M5 88L64 42L125 88L64 166Z" fill="#75b957" opacity=".8"/>
                              <path d="M8 88L64 43L121 88L64 163Z" fill="none" stroke="#e4d4b0" strokeWidth="12" strokeLinejoin="round"/>
                              <path d="M8 88L64 43L121 88L64 163Z" fill="none" stroke="#f8edcf" strokeWidth="2" strokeLinejoin="round"/>
                              {/* Fine stone joints and planted lawn islands. */}
                              <path d="M64 45L64 161M10 88L64 129L119 88M36 65L64 86L92 65" fill="none" stroke="#c9b895" strokeWidth="1" strokeDasharray="2 5" opacity=".7"/>
                              <path d="M5 87L18 77L31 87L18 97Z M98 110L111 101L123 110L111 119Z" fill="#4a963d" stroke="#a8cb78" strokeWidth="1"/>
                              <path d="M5 87L18 77L31 87L18 97Z M98 110L111 101L123 110L111 119Z" fill="none" stroke="#d4e4a0" strokeWidth="1" strokeDasharray="2 2"/>

                              <path d="M64 42L64 12M8 88L36 109M121 88L92 109M64 163L64 133" stroke="#e4d4b0" strokeWidth="8" strokeLinecap="round"/>
                              <path d="M64 42L64 12M8 88L36 109M121 88L92 109M64 163L64 133" stroke="#f8edcf" strokeWidth="1.5" strokeDasharray="4 5"/>
                              <ellipse cx="64" cy="88" rx="23" ry="17" fill="#c9b999" stroke="#8f8067" strokeWidth="2"/>
                              <ellipse cx="64" cy="86" rx="16" ry="11" fill="#168fc0" stroke="#f4e8d0" strokeWidth="3"/>
                              <ellipse cx="64" cy="86" rx="10" ry="6" fill="#42c4dd" stroke="#b5eced" strokeWidth="1.5"/>
                              <path d="M64 83Q58 72 64 68Q70 73 64 83M64 82Q73 74 76 78Q73 85 64 82" fill="#f3fbf7" stroke="#b7e9e9" strokeWidth="1"/>
                              <path d="M64 83V71" stroke="#f6ffff" strokeWidth="2"/>
                              <path d="M64 68L61 75L67 75Z" fill="#e8ffff"/>
                              <path d="M13 44L28 32L43 44L28 56Z" fill="#9b7049" stroke="#654b35" strokeWidth="2"/>
                              <path d="M17 43L28 34L39 43V58H17Z" fill="#bd8952" stroke="#654b35" strokeWidth="1.5"/>
                              <path d="M15 43L28 29L41 43" fill="#754b2d" stroke="#e2bb79" strokeWidth="2.5"/>
                              <path d="M21 47V57M35 47V57" stroke="#f1d49b" strokeWidth="2"/>
                              <path d="M89 28L111 28L120 42L98 42Z" fill="#d7a24a" stroke="#8a6138" strokeWidth="2"/>
                              <path d="M94 26L115 26L123 39L102 39Z" fill="#e5bb62" stroke="#8a6138" strokeWidth="1.5"/>
                              <path d="M98 39V58M108 39V58M119 39V58" stroke="#4776a0" strokeWidth="2.5"/>
                              <path d="M96 48L119 48M98 54L120 54" stroke="#d84f3f" strokeWidth="2.5"/>
                              <path d="M94 25L104 16L115 25Z" fill="#e74d3e" stroke="#a73a34" strokeWidth="1.5"/>
                              <path d="M87 61L101 53L115 61L101 69Z" fill="#d5b27b" stroke="#9b7c51" strokeWidth="1.5"/>
                              <path d="M11 126L24 118L37 126L24 134Z" fill="#a5c66c" stroke="#58804a" strokeWidth="1.5"/>
                              <path d="M88 128L103 119L117 127L102 136Z" fill="#a5c66c" stroke="#58804a" strokeWidth="1.5"/>
                              {[[14,21],[43,16],[91,18],[116,19],[15,153],[110,153],[28,69],[100,99],[34,137],[92,146],[49,29],[78,151]].map(([tx,ty],i)=><g key={'park-tree-3d-'+i}>
                                <MapTree x={tx} y={ty-3} variant={i%3} scale={0.62}/>
                              </g>)}
                              {[[43,75],[83,75],[44,111],[84,112],[21,95],[108,94]].map(([bx,by],i)=><g key={'park-flowerbed-'+i}>
                                <ellipse cx={bx} cy={by} rx="9" ry="5" fill="#477a3e" stroke="#d5dca0" strokeWidth="1.2"/>
                                <circle cx={bx-4} cy={by-1} r="2" fill={i%2?'#f18ab2':'#f6d05a'}/>
                                <circle cx={bx+1} cy={by-2} r="2" fill="#fff0d0"/>
                                <circle cx={bx+5} cy={by+1} r="2" fill="#e86b85"/>
                              </g>)}
                              {[[47,58],[80,116],[31,93],[97,91]].map(([bx,by],i)=><g key={'park-bench-3d-'+i}>
                                <path d={'M'+(bx-5)+' '+by+'h10'} stroke="#744d31" strokeWidth="3.5" strokeLinecap="round"/>
                                <path d={'M'+(bx-4)+' '+(by-2)+'v5M'+(bx+4)+' '+(by-2)+'v5'} stroke="#e2c99a" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M3 9L3 166M127 9V166" stroke="#dce8c3" strokeWidth="1.5" opacity=".8"/>
                              {Array.from({length:8},(_,i)=><g key={'park-lamp-'+i}>
                                <path d={'M'+(8+i*16)+' '+(i%2?7:168)+'v-8'} stroke="#4a4b40" strokeWidth="1.5"/>
                                <circle cx={8+i*16} cy={i%2?7:160} r="2.5" fill="#fff2b0" stroke="#786c50" strokeWidth="1"/>
                              </g>)}
                            </g>}
                            {type==='taxi'&&<g className="taxi-dispatch-office-3d">
                              <path d="M3 141L29 121H118L93 158H3Z" fill="#a5ad91" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 134L31 120H113L92 143H9Z" fill="#6c9659"/>
                              <path d="M16 78H92V137H16Z" fill="#e4d4bd" stroke="#827467" strokeWidth="2"/>
                              <path d="M92 78L115 61V122L92 137Z" fill="#c6ad90" stroke="#827467" strokeWidth="2"/>
                              <path d="M9 78L34 52H115L92 78Z" fill="#f4e7d2" stroke="#92806d" strokeWidth="2"/>
                              <path d="M16 87H92V94H16Z" fill="#43a7a5"/>
                              <path d="M16 116H92V124H16Z" fill="#d2a35a"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#318c91"/>
                              <path d="M92 116L115 99V107L92 124Z" fill="#bd914f"/>
                              {Array.from({length:3},(_,i)=><g key={'taxi-office-window-'+i}>
                                <rect x={22+i*22} y="98" width="16" height="15" rx="1" fill="#78b8c5" stroke="#f4e9d8" strokeWidth="2"/>
                                <path d={'M'+(30+i*22)+' 98V113'} stroke="#d9eeee" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M98 97L111 87V114L98 124Z" fill="#76b7c1" stroke="#eee5d4" strokeWidth="1.5"/>
                              <rect x="43" y="124" width="26" height="13" fill="#58757a" stroke="#f2e7d5" strokeWidth="2"/>
                              <path d="M56 124V137" stroke="#e0e9df" strokeWidth="1.5"/>
                              <path d="M14 78L34 54H93V78Z" fill="#eadac2" stroke="#a48d70" strokeWidth="2"/>
                              <path d="M15 46L34 28H95V53H15Z" fill="#f0c044" stroke="#9e702e" strokeWidth="2"/>
                              <rect x="20" y="32" width="68" height="18" rx="2" fill="#f2bd35" stroke="#986c2b" strokeWidth="1.5"/>
                              <text x="54" y="44" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#342b1d">اداره تاکسیرانی</text>
                              <path d="M25 53H88" stroke="#f8e6b5" strokeWidth="3"/>
                              <path d="M32 18V69" stroke="#776b50" strokeWidth="2"/>
                              <path d="M34 20L52 26L34 33Z" fill="#fff" stroke="#b8b2a1" strokeWidth="1"/>
                              <path d="M34 25H52" stroke="#23945a" strokeWidth="3"/>
                              <path d="M34 31H52" stroke="#d34a43" strokeWidth="3"/>
                              <path d="M32 20L32 32" stroke="#d6d1c5" strokeWidth="1"/>
                              <rect x="35" y="12" width="24" height="10" rx="2" fill="#5f6b6d" stroke="#ded5c2" strokeWidth="1.5"/>
                              <circle cx="47" cy="17" r="3" fill="#39484a"/>
                              <path d="M72 18L85 11L98 18L85 25Z" fill="#2d78b5" stroke="#e0e8df" strokeWidth="1.5"/>
                              <path d="M76 17L85 13L93 17L84 22Z" fill="#8bc5df"/>
                              <path d="M5 145H97" stroke="#eee3ce" strokeWidth="3"/>
                              {[[14,119],[108,126],[20,145],[101,145],[10,91],[112,91]].map(([tx,ty],i)=><g key={'taxi-landscape-'+i}>
                                <circle cx={tx} cy={ty+5} r="7" fill="#365b37" opacity=".3"/>
                                <circle cx={tx} cy={ty} r={i<2?9:6} fill={i%2?'#4b8548':'#61964e'} stroke="#b2cc87" strokeWidth="1.3"/>
                                <circle cx={tx-2} cy={ty-3} r="2.5" fill="#91b96b"/>
                              </g>)}
                              <path d="M7 139L29 122H41L24 148Z" fill="#d7d0c0"/>
                              <path d="M79 141L98 124H113L97 149Z" fill="#d7d0c0"/>
                              <g transform="translate(14 145) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#f0bf35" stroke="#62543a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8d1d8" stroke="#62543a" strokeWidth="2"/>
                                <rect x="34" y="-25" width="13" height="5" rx="1" fill="#f7dc6d"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(72 145) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e9b72e" stroke="#62543a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8d1d8" stroke="#62543a" strokeWidth="2"/>
                                <rect x="34" y="-25" width="13" height="5" rx="1" fill="#f7dc6d"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                            </g>}
                            {type==='realtor'&&<g className="realtor-office-3d">
                              <path d="M5 140L30 121H116L92 157H5Z" fill="#b9a98d" stroke="#e5d7bd" strokeWidth="2"/>
                              <path d="M10 133L31 120H113L92 141H10Z" fill="#d9d4c7"/>
                              <path d="M17 76H91V137H17Z" fill="#d8c6ae" stroke="#776b61" strokeWidth="2"/>
                              <path d="M91 76L113 60V122L91 137Z" fill="#b58a68" stroke="#776b61" strokeWidth="2"/>
                              <path d="M10 76L34 51H113L91 76Z" fill="#f1e4d3" stroke="#88776b" strokeWidth="2"/>
                              <path d="M17 85H91V93H17Z" fill="#236fa7"/>
                              <path d="M17 115H91V123H17Z" fill="#df8741"/>
                              <path d="M91 85L113 69V77L91 93Z" fill="#1e5c92"/>
                              <path d="M91 115L113 99V107L91 123Z" fill="#c76f34"/>
                              <rect x="24" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <rect x="46" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <rect x="68" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <path d="M32 98V113M54 98V113M76 98V113" stroke="#d7eef0" strokeWidth="1.5"/>
                              <rect x="43" y="124" width="24" height="13" fill="#355d72" stroke="#f1e6d5" strokeWidth="2"/>
                              <path d="M55 124V137" stroke="#dce8df" strokeWidth="1.5"/>
                              <path d="M14 76L30 59H95V76Z" fill="#f5eee2" stroke="#a78b6c" strokeWidth="2"/>
                              <path d="M20 78L20 53L38 35L58 53V78Z" fill="#2d78ad" stroke="#f2d18a" strokeWidth="3"/>
                              <path d="M16 53L38 30L61 53" fill="none" stroke="#f1b94c" strokeWidth="6" strokeLinejoin="round"/>
                              <rect x="24" y="56" width="29" height="19" rx="2" fill="#2373aa" stroke="#f7cf69" strokeWidth="3"/>
                              <text x="38.5" y="70" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#fff4d5">املاک</text>
                              <path d="M22 80H87" stroke="#f4bd4c" strokeWidth="5"/>
                              <rect x="26" y="79" width="60" height="17" rx="2" fill="#2373aa" stroke="#f5d078" strokeWidth="2"/>
                              <text x="56" y="86" textAnchor="middle" fontSize="5.8" fontWeight="bold" fill="#fff">مشاور املاک</text>
                              <text x="56" y="93" textAnchor="middle" fontSize="4.7" fontWeight="bold" fill="#ffe18b">REAL ESTATE</text>
                              <path d="M96 98L109 89V111L96 120Z" fill="#2773a5" stroke="#e8d9bf" strokeWidth="2"/>
                              <path d="M99 103L104 99L109 103L104 107Z" fill="#f3c35b"/>
                              <rect x="31" y="18" width="26" height="14" rx="2" fill="#6c7780" stroke="#e8dfd1" strokeWidth="2"/>
                              <circle cx="44" cy="25" r="5" fill="#414b53" stroke="#d7d9d3" strokeWidth="1.5"/>
                              <path d="M40 25H48M44 21V29" stroke="#b8c2c1" strokeWidth="1"/>
                              <path d="M71 23L83 15L96 23L84 31Z" fill="#2d77b5" stroke="#dce8e7" strokeWidth="1.5"/>
                              <path d="M75 22L83 17L90 22L82 27Z" fill="#8bc5df"/>
                              <path d="M10 142H94" stroke="#f4ead8" strokeWidth="3"/>
                              {[[15,119],[105,126],[20,145],[101,145]].map(([tx,ty],i)=><g key={'realtor-landscape-'+i}>
                                <circle cx={tx} cy={ty+5} r="7" fill="#365b37" opacity=".3"/>
                                <circle cx={tx} cy={ty} r="7" fill={i%2?'#4c8546':'#61944e'} stroke="#a8c77d" strokeWidth="1.3"/>
                              </g>)}
                              <g transform="translate(7 146) scale(.31)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#2889c5" stroke="#52636a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#52636a" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(78 146) scale(.31)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e7a5d1" stroke="#52636a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#52636a" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <path d="M5 148L17 140L27 148" fill="none" stroke="#e8dfcc" strokeWidth="2"/>
                            </g>}
                            {type==='factory'&&<g className="factory-animated-visual">
                              <path d="M9 132L30 113H112L91 150H9Z" fill="#aeb49e"/>
                              <path d="M24 80L48 62V79L70 62V79L91 62V139H24Z" fill="#8a9690" stroke="#d7d8c6" strokeWidth="3"/>
                              <path d="M34 62V35H48V62M77 62V27H91V62" fill="#687c7a" stroke="#d7d8c6" strokeWidth="3"/>
                              <g className="factory-smoke" fill="#d9dfd6" pointerEvents="none">
                                <circle className="smoke-puff smoke-puff-one" cx="41" cy="31" r="5"/>
                                <circle className="smoke-puff smoke-puff-two" cx="84" cy="23" r="4.5"/>
                                <circle className="smoke-puff smoke-puff-three" cx="45" cy="25" r="3.5"/>
                              </g>
                              <rect x="37" y="98" width="17" height="22" fill="#385a61"/>
                              <rect x="65" y="98" width="17" height="22" fill="#385a61"/>
                              <path d="M24 83H91" stroke="#e0b85d" strokeWidth="4"/>
                            </g>}
                            {type==='club'&&<g className="nightclub-3d-reference" transform="translate(0 -25) scale(1 1.17)">
                              <path d="M1 143L26 119H119L96 160H1Z" fill="#343a48" stroke="#b8a9b5" strokeWidth="2"/>
                              <path d="M7 139L29 119H113L91 151H7Z" fill="#343b43" stroke="#d4c7b7" strokeWidth="1.5"/>
                              <path d="M14 135L35 115H108L88 146H14Z" fill="#303345" stroke="#c6a9c2" strokeWidth="2"/>
                              <path d="M22 75Q22 52 43 48L85 48L101 61V126L83 139H27Q20 135 20 124Z" fill="#252c48" stroke="#e0b2d7" strokeWidth="2.5"/>
                              <path d="M22 75Q22 55 42 51L63 51V125Q63 136 52 136H28Q20 132 20 122Z" fill="#203d59" stroke="#c77ce7" strokeWidth="2"/>
                              <path d="M63 51H86L101 62V124L84 137H63Z" fill="#172944" stroke="#b87be2" strokeWidth="2"/>
                              <path d="M27 81Q28 62 44 59H59V123Q59 131 51 131H31Q26 128 26 120Z" fill="#275b7b" stroke="#7ee5f2" strokeWidth="1.5"/>
                              <path d="M31 83Q33 66 46 64H57V121Q57 127 50 127H34Z" fill="#326c8d"/>
                              <path d="M64 59H83L96 68V119L82 130H64Z" fill="#263e61" stroke="#8fd7e9" strokeWidth="1.5"/>
                              <path d="M29 91Q43 84 58 91M29 108Q43 101 58 108M66 91H94M66 109H94" stroke="#a8e7f2" strokeWidth="1.4" opacity=".8"/>
                              {Array.from({length:6},(_,i)=><g key={'club-dancer-'+i}>
                                <circle cx={33+i*9} cy={105+(i%2)*3} r="2.1" fill="#16182a"/>
                                <path d={'M'+(33+i*9)+' '+(108+(i%2)*3)+'v9m0 -6l-3 4m3 -4l3 3m-3 3l-2 5m2 -5l3 5'} stroke="#17172a" strokeWidth="2" strokeLinecap="round"/>
                              </g>)}
                              <path d="M18 72Q18 47 43 43H84Q105 44 107 65" fill="none" stroke="#e94de9" strokeWidth="5"/>
                              <path d="M18 72Q18 47 43 43H84Q105 44 107 65" fill="none" stroke="#ffb5ff" strokeWidth="1.4"/>
                              <path d="M21 123H102" stroke="#ed4be9" strokeWidth="4"/>
                              <path d="M29 48L47 31H94L106 45L91 60H45Z" fill="#202a45" stroke="#d6b1d5" strokeWidth="2"/>
                              <path d="M42 43L53 33H91L100 44L88 54H48Z" fill="#252d4a"/>
                              <path d="M54 31L61 21H94L104 32L94 43H58Z" fill="#293451" stroke="#a879c8" strokeWidth="1.5"/>
                              <path d="M77 26H102L111 36L101 47H78Z" fill="#242b47" stroke="#e9b5e5" strokeWidth="2"/>
                              <path d="M83 31H106L111 37L103 45H83Z" fill="#302b50"/>
                              <path d="M84 34L94 30L101 34L94 40Z" fill="none" stroke="#f04bea" strokeWidth="2"/>
                              <path d="M90 29L96 40L102 29" fill="none" stroke="#ff73f4" strokeWidth="2"/>
                              <path d="M91 41H108" stroke="#f65cf0" strokeWidth="2"/>
                              <text x="94" y="52" textAnchor="middle" fontSize="10" fontWeight="900" fill="#ff75f4" stroke="#8b329b" strokeWidth=".5">CLUB</text>
                              <path d="M72 138H96V151H72Z" fill="#a62f49" stroke="#e9c3a0" strokeWidth="1.5"/>
                              <path d="M77 138V151M84 138V151M91 138V151" stroke="#f2d6c5" strokeWidth="1"/>
                              <path d="M75 137L85 127L96 137" fill="#f3d9b4" stroke="#c9a477" strokeWidth="1.5"/>
                              <path d="M12 132L12 107M112 132L112 104" stroke="#74553c" strokeWidth="3"/>
                              <path d="M12 108Q-1 99 4 91Q12 96 14 103Q17 91 26 91Q25 102 15 108Q26 105 29 113Q19 116 12 108" fill="#37935d" stroke="#21694b" strokeWidth="1"/>
                              <path d="M112 105Q99 96 103 87Q112 93 114 100Q119 87 127 89Q125 100 115 106Q126 103 129 111Q119 114 112 105" fill="#37935d" stroke="#21694b" strokeWidth="1"/>
                              {[[17,140],[106,139],[39,147],[59,146]].map(([x,y],i)=><g key={'club-shrub-'+i}>
                                <circle cx={x} cy={y} r="5" fill="#34794a"/><circle cx={x-2} cy={y-2} r="3" fill="#69b65b"/>
                              </g>)}
                              {[[10,119],[108,120],[31,151],[101,151]].map(([x,y],i)=><g key={'club-lamp-'+i}>
                                <path d={'M'+x+' '+y+'v-12'} stroke="#3b3e4c" strokeWidth="2"/>
                                <circle cx={x} cy={y-13} r="2.8" fill="#fff0b0" stroke="#c8a86d" strokeWidth="1"/>
                              </g>)}
                              {/* Added upper storey bands and layered violet/blue neon trim. */}
                              <path d="M24 78H99M24 98H99M24 118H99" stroke="#8c4cff" strokeWidth="2.8" opacity=".92"/>
                              <path d="M25 79H98M25 99H98M25 119H98" stroke="#4bdcff" strokeWidth="1.1" opacity=".95"/>
                              <path d="M20 74Q20 50 43 46H84Q103 47 105 67" fill="none" stroke="#a34dff" strokeWidth="3.5" opacity=".95"/>
                              <path d="M22 135H101" stroke="#36cfff" strokeWidth="3.2" opacity=".95"/>
                              {Array.from({length:4},(_,i)=><g key={'club-extra-floor-'+i}>
                                <rect x={31+i*16} y={65+(i%2)*2} width="8" height="9" rx="1" fill="#80dfff" opacity=".9"/>
                                <rect x={31+i*16} y={86+(i%2)*2} width="8" height="9" rx="1" fill="#a77aff" opacity=".92"/>
                              </g>)}
                              <path d="M20 70L14 76V126M102 68L109 74V122" fill="none" stroke="#35cfff" strokeWidth="2.5" opacity=".9"/>
                              <path d="M24 143H98" stroke="#bd5cff" strokeWidth="3" opacity=".95"/>
                            </g>}
                            {type==='casino'&&<g className="casino-tower-3d" transform="translate(0 -24) scale(1 1.16)">
                              <path d="M1 146L28 119H119L96 163H1Z" fill="#39433d" stroke="#c6a45e" strokeWidth="2"/>
                              <path d="M8 142L31 121H113L92 154H8Z" fill="#344c3c" stroke="#7d9a57" strokeWidth="2"/>
                              <path d="M14 137L34 119H109L91 148H14Z" fill="#252c43" stroke="#e9b64d" strokeWidth="2"/>
                              <path d="M34 47Q34 34 47 34H79Q93 34 93 48V121Q93 137 79 137H47Q33 137 33 121Z" fill="#17264b" stroke="#e6a936" strokeWidth="3"/>
                              <path d="M93 48L109 37V115L93 130Z" fill="#151f3e" stroke="#b77c2c" strokeWidth="2"/>
                              <path d="M39 49Q39 40 48 40H78Q87 40 87 49V122Q87 130 78 130H48Q39 130 39 122Z" fill="#243f70"/>
                              <path d="M40 57H87M40 80H87M40 103H87M40 124H87" stroke="#e7ad3f" strokeWidth="3.5"/>
                              {Array.from({length:5},(_,i)=><g key={'casino-window-column-'+i}>
                                <path d={'M'+(44+i*9)+' 58V76M'+(44+i*9)+' 82V99M'+(44+i*9)+' 105V121'} stroke="#76c5e0" strokeWidth="4" opacity=".9"/>
                                <path d={'M'+(45+i*9)+' 58V76M'+(45+i*9)+' 82V99M'+(45+i*9)+' 105V121'} stroke="#d7f0f3" strokeWidth="1" opacity=".8"/>
                              </g>)}
                              <path d="M28 66Q16 72 16 88V119Q16 132 30 136" fill="none" stroke="#eab545" strokeWidth="7"/>
                              <path d="M28 66Q16 72 16 88V119Q16 132 30 136" fill="none" stroke="#fff0a0" strokeWidth="1.8"/>
                              <path d="M88 66Q103 70 103 88V113" fill="none" stroke="#eab545" strokeWidth="6"/>
                              <path d="M31 38Q31 27 44 27H82Q96 27 96 40V48H31Z" fill="#1d315d" stroke="#f0c04e" strokeWidth="3"/>
                              <path d="M40 29H87V37H40Z" fill="#31518a"/>
                              <circle cx="64" cy="33" r="10" fill="#dcae45" stroke="#fff0a2" strokeWidth="2"/>
                              <text x="64" y="37" textAnchor="middle" fontSize="12" fontWeight="900" fill="#273455">♠</text>
                              <path d="M57 27V10M64 27V3M71 27V13" stroke="#f6c64e" strokeWidth="2.5" strokeLinecap="round"/>
                              <circle cx="64" cy="3" r="2" fill="#fff3ac"/>
                              <path d="M23 118Q23 105 36 105H91Q105 105 105 119V139H23Z" fill="#272b4a" stroke="#edb642" strokeWidth="3"/>
                              <path d="M27 117Q27 109 38 109H89Q101 109 101 119V124H27Z" fill="#4a2867" stroke="#f079d9" strokeWidth="2"/>
                              <path d="M29 123H100" stroke="#ff9ce8" strokeWidth="2"/>
                              <path d="M27 126H101V139H27Z" fill="#dca73c" stroke="#fff0a0" strokeWidth="2"/>
                              <rect x="34" y="127" width="60" height="10" rx="3" fill="#35204f" stroke="#f18ee7" strokeWidth="1.5"/>
                              <text x="64" y="135" textAnchor="middle" fontSize="8" fontWeight="900" fill="#ffe17b">CASINO</text>
                              <path d="M39 109L46 99L54 108L62 97L70 108L78 99L88 109" fill="#fff0d6" stroke="#d9a83d" strokeWidth="1.5"/>
                              <path d="M45 103L50 98L55 103L50 108Z" fill="#d94758"/><path d="M59 103L64 98L69 103L64 108Z" fill="#f3f0e5"/><path d="M73 103L78 98L83 103L78 108Z" fill="#25354e"/>
                              <path d="M42 139H86V151H42Z" fill="#e7b44a" stroke="#fff0a0" strokeWidth="2"/>
                              <path d="M47 140V151M56 140V151M65 140V151M74 140V151M83 140V151" stroke="#694a2d" strokeWidth="2"/>
                              <path d="M53 151L64 160L75 151" fill="#b83242" stroke="#f5d477" strokeWidth="2"/>
                              <path d="M27 50Q27 43 35 40L42 39" fill="none" stroke="#f4c85a" strokeWidth="4"/>
                              <path d="M90 41L101 33" stroke="#f4c85a" strokeWidth="4"/>
                              {[[15,129],[112,128],[20,148],[105,148]].map(([x,y],i)=><g key={'casino-palm-'+i}>
                                <path d={'M'+x+' '+(y+10)+'l-1 -13'} stroke="#80613b" strokeWidth="3"/>
                                <path d={'M'+(x-10)+' '+(y-2)+'q8 -12 12 0q8 -13 12 0q-10 -4 -12 5q-5 -7 -12 -5'} fill="#4d9b43" stroke="#2e6e3c" strokeWidth="1"/>
                              </g>)}
                              {[[10,136],[115,137]].map(([x,y],i)=><g key={'casino-fountain-'+i} className="casino-fountain-water">
                                <ellipse cx={x} cy={y+5} rx="10" ry="5" fill="#6aa8c2" stroke="#e4d8ba" strokeWidth="2"/>
                                <path d={'M'+x+' '+y+'q-4 -9 0 -12q4 5 0 12'} fill="none" stroke="#8be5fa" strokeWidth="2"/>
                              </g>)}
                              {[[28,153],[96,153],[13,115],[113,115]].map(([x,y],i)=><g key={'casino-light-'+i}>
                                <path d={'M'+x+' '+y+'v-10'} stroke="#333b48" strokeWidth="2"/>
                                <circle cx={x} cy={y-11} r="3" fill="#ffe58b" stroke="#fff4c4" strokeWidth="1"/>
                              </g>)}
                              <path d="M4 157H97" stroke="#eee0bf" strokeWidth="3"/>
                              {/* Two additional illuminated casino levels and neon edge lighting. */}
                              <path d="M36 64H91M36 84H91M36 105H91" stroke="#8e4cff" strokeWidth="2.8" opacity=".95"/>
                              <path d="M37 66H90M37 86H90M37 107H90" stroke="#39cfff" strokeWidth="1.2" opacity=".98"/>
                              {Array.from({length:5},(_,i)=><g key={'casino-neon-window-'+i}>
                                <rect x={43+i*9} y="67" width="4" height="11" rx="1" fill="#7ce7ff"/>
                                <rect x={43+i*9} y="88" width="4" height="11" rx="1" fill="#c17aff"/>
                              </g>)}
                              <path d="M29 52Q25 55 25 68V119Q25 132 34 137M96 51Q105 57 105 70V117" fill="none" stroke="#a44dff" strokeWidth="3" opacity=".95"/>
                              <path d="M20 116H108" stroke="#38d7ff" strokeWidth="3" opacity=".95"/>
                              <path d="M23 145H101" stroke="#b65cff" strokeWidth="3.5" opacity=".95"/>
                              <path d="M31 39H96" stroke="#43dfff" strokeWidth="2.5" opacity=".9"/>
                            </g>}
                            {type==='tower'&&<g className="mf-skyscraper-3d">
                              {/* Deep podium and cast shadow */}
                              <path d="M3 145L31 119H120L96 164H3Z" fill="#192b31" opacity=".55"/>
                              <path d="M7 139L31 119H116L94 151H7Z" fill="#687c79" stroke="#d7d1b7" strokeWidth="2"/>
                              <path d="M13 134L34 113H111L91 145H13Z" fill="#9ba99d" stroke="#e5ddc5" strokeWidth="2"/>
                              <path d="M19 126L39 108H103L85 137H19Z" fill="#354d55" stroke="#c6d6d1" strokeWidth="2"/>
                              {/* Main tower: front face, right side and roof */}
                              <path d="M39 44L91 44L91 125L39 125Z" fill="#397b8a" stroke="#d8e6df" strokeWidth="2"/>
                              <path d="M91 44L108 32L108 113L91 125Z" fill="#214d5c" stroke="#9bb9b8" strokeWidth="2"/>
                              <path d="M29 44L48 25L108 25L91 44Z" fill="#b9d1c9" stroke="#e2ece2" strokeWidth="2"/>
                              <path d="M48 25L108 25L108 32L48 32Z" fill="#6d9ba0"/>
                              {/* Stepped crown and rooftop mechanical penthouse */}
                              <path d="M47 25V15L57 7H83L92 15V25Z" fill="#477d89" stroke="#d8e6df" strokeWidth="2"/>
                              <path d="M57 15H83V25H57Z" fill="#83b5b7"/>
                              <path d="M67 7V-2M72 7V-8" stroke="#c8d8cf" strokeWidth="2"/>
                              <circle cx="72" cy="-9" r="2" fill="#f3d48b"/>
                              <path d="M39 48L91 48M39 64L91 64M39 80L91 80M39 96L91 96M39 112L91 112" stroke="#c4e0dc" strokeWidth="2" opacity=".85"/>
                              <path d="M91 48L108 36M91 64L108 52M91 80L108 68M91 96L108 84M91 112L108 100" stroke="#86b4b8" strokeWidth="1.8"/>
                              {/* Repeating glazed window bays */}
                              {Array.from({length:5},(_,i)=><g key={'tower-floor-'+i}>
                                <path d={'M'+(44+i*9)+' 51V61M'+(44+i*9)+' 67V77M'+(44+i*9)+' 83V93M'+(44+i*9)+' 99V109'} stroke="#a9dce2" strokeWidth="4"/>
                                <path d={'M'+(45+i*9)+' 51V61M'+(45+i*9)+' 67V77M'+(45+i*9)+' 83V93M'+(45+i*9)+' 99V109'} stroke="#e3f3eb" strokeWidth="1" opacity=".8"/>
                              </g>)}
                              <path d="M39 44V125M91 44V125" stroke="#e1e9dd" strokeWidth="2"/>
                              <path d="M98 41V119" stroke="#8ab7b9" strokeWidth="1.5" opacity=".8"/>
                              {/* Illuminated crown band and corner highlights */}
                              <path d="M38 43H92" stroke="#f0d58f" strokeWidth="3"/>
                              <path d="M39 122H91L103 114" fill="none" stroke="#f0d58f" strokeWidth="3"/>
                              {/* Podium glazing and grand entrance */}
                              <path d="M27 126L43 110H91L78 132H27Z" fill="#254b58" stroke="#d6e0d2" strokeWidth="1.5"/>
                              <path d="M34 124L45 113H55L47 126Z" fill="#9bd1d4"/>
                              <path d="M58 126L67 113H78L70 126Z" fill="#8bc3cc"/>
                              <path d="M79 126L87 113H94L87 126Z" fill="#6ba6b3"/>
                              <path d="M51 127L61 115H73L65 130Z" fill="#172f3b" stroke="#e6d9b8" strokeWidth="1.5"/>
                              <path d="M47 132L65 132L72 139H40Z" fill="#d9c9a8" stroke="#8d8d78" strokeWidth="1.5"/>
                              <path d="M30 141H96" stroke="#f1e4c5" strokeWidth="3"/>
                              {/* Architectural lighting */}
                              <path d="M36 47V119M94 45L105 37V110" stroke="#f5d58b" strokeWidth="1.5" opacity=".8"/>
                              <circle cx="45" cy="134" r="2" fill="#ffe5a0"/>
                              <circle cx="84" cy="134" r="2" fill="#ffe5a0"/>
                            </g>}
                            <text x="65" y="169" textAnchor="middle" fontSize="10" fontWeight="bold" letterSpacing=".6" fill="#f5edda" stroke="#26352a" strokeWidth="2" paintOrder="stroke">{labels[type]}</text>
                          </g>;
                        })}
                        <g transform={'translate('+(x+8)+' '+(y-25)+')'}>
                          <rect width="100" height="22" rx="8" fill="#14251f" stroke="#dfc28c" strokeWidth="2"/>
                          <text x="50" y="15" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#fff0cc">{c+1}-{r+1}</text>
                        </g>
                      </g>;
                    })()}
                  </g>
                  {!(r===0&&c===2)&&<g className="block-internal-alleys">
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="#303936" strokeWidth="14"/>
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="url(#nc-asphalt-grain)" strokeWidth="10" opacity=".62" pointerEvents="none"/>
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="#c9bd99" strokeWidth="1.8" strokeDasharray="9 10" opacity=".85"/>
                  </g>}
                </g>;
              }))}
              {Array.from({length:5},(_,i)=>{
                const y=350+i*430+390;
                return <g key={'nexora-cross-street-'+i}>
                  <rect x="270" y={y} width="2060" height="40" fill="#252d2a"/>
                  <rect x="270" y={y+1} width="2060" height="38" fill="url(#nc-asphalt-grain)" opacity=".76" pointerEvents="none"/>
                  <path d={'M285 '+(y+20)+'H2315'} stroke="#c8bc98" strokeWidth="2" strokeDasharray="18 22" opacity=".7"/>
                </g>;
              })}
              {Array.from({length:5},(_,i)=>{
                const x=330+i*332+300;
                return <g key={'nexora-side-street-'+i}>
                  <rect x={x} y="300" width="32" height="2640" fill="#252d2a"/>
                  <rect x={x+1} y="300" width="30" height="2640" fill="url(#nc-asphalt-grain)" opacity=".76" pointerEvents="none"/>
                  <path d={'M'+(x+16)+' 310V2930'} stroke="#c8bc98" strokeWidth="2" strokeDasharray="18 22" opacity=".7"/>
                </g>;
              })}
            </g>
            <g className="city-curb-network" pointerEvents="none" opacity=".78">
              {Array.from({length:7},(_,i)=>{
                const x=300+i*332;
                return <path key={'nexora-curb-v-'+i} d={'M'+x+' 320V2880'} stroke="#bdb28f" strokeWidth="3"/>;
              })}
              {Array.from({length:7},(_,i)=>{
                const y=320+i*430;
                return <path key={'nexora-curb-h-'+i} d={'M300 '+y+'H2300'} stroke="#bdb28f" strokeWidth="3"/>;
              })}
            </g>
          </g>
          <path d="M470 105 Q650 55 820 105 Q1010 50 1190 95 Q1380 45 1570 100 Q1770 55 1940 120 Q2290 170 2440 470 Q2500 650 2450 850 Q2510 1040 2455 1240 Q2510 1450 2450 1660 Q2500 1880 2440 2070 Q2500 2320 2350 2580 Q2240 2800 1980 2920 Q1780 3020 1570 2990 Q1350 3080 1160 3015 Q950 3090 770 3015 Q500 3060 290 2860 Q95 2670 145 2420 Q80 2200 140 1990 Q80 1780 140 1570 Q75 1360 135 1150 Q70 920 150 710 Q120 420 300 230 Q380 145 470 105Z" fill="none" stroke="#d9c18b" strokeWidth="76" strokeLinejoin="round" opacity=".98"/>
          <path d="M470 105 Q650 55 820 105 Q1010 50 1190 95 Q1380 45 1570 100 Q1770 55 1940 120 Q2290 170 2440 470 Q2500 650 2450 850 Q2510 1040 2455 1240 Q2510 1450 2450 1660 Q2500 1880 2440 2070 Q2500 2320 2350 2580 Q2240 2800 1980 2920 Q1780 3020 1570 2990 Q1350 3080 1160 3015 Q950 3090 770 3015 Q500 3060 290 2860 Q95 2670 145 2420 Q80 2200 140 1990 Q80 1780 140 1570 Q75 1360 135 1150 Q70 920 150 710 Q120 420 300 230 Q380 145 470 105Z" fill="url(#nc-sand)" stroke="#f5e4b7" strokeWidth="28"/>
          <path d="M470 145 Q650 95 820 145 Q1010 90 1190 135 Q1380 85 1570 140 Q1770 95 1940 160 Q2250 205 2400 480 Q2460 650 2410 850 Q2470 1040 2415 1240 Q2470 1450 2410 1660 Q2460 1880 2400 2070 Q2460 2320 2310 2560 Q2200 2760 1960 2880 Q1780 2980 1570 2950 Q1350 3040 1160 2965 Q950 3015 770 2965 Q520 3000 330 2820 Q145 2640 190 2420 Q135 2200 190 1990 Q135 1780 190 1570 Q130 1360 185 1150 Q125 920 200 710 Q175 440 330 270 Q400 185 470 145Z" fill="url(#nc-land)" stroke="#c6ad79" strokeWidth="9"/>
          <g clipPath="url(#nc-island-clip)">
            <rect x="120" y="80" width="2400" height="3000" fill="url(#nc-land)"/>
            <path d="M260 280H2340V2920H260Z" fill="#6f8964" opacity=".38"/>
            <rect x="260" y="280" width="2080" height="2640" rx="34" fill="#252d2a" stroke="#c9b783" strokeWidth="10"/>
            <rect x="284" y="304" width="2032" height="2592" rx="23" fill="#3c4640" stroke="#9b987b" strokeWidth="5"/>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#171e1d" strokeWidth="54"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#515b54" strokeWidth="43"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" fill="none" stroke="url(#nc-asphalt-grain)" strokeWidth="40" opacity=".72" pointerEvents="none"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#c5b990" strokeWidth="2.5" strokeDasharray="18 22" opacity=".72"/>
            </g>
            <g>
              {Array.from({length:6},(_,i)=>{
                const x=330+i*332, y=350;
                return <g key={'nexora-main-column-'+i}>
                  {i>0&&<g><rect x={x-32} y="320" width="32" height="2560" fill="#252d2a"/><path d={'M'+(x-16)+' 340V2860'} stroke="#c4b990" strokeWidth="2" strokeDasharray="15 22" opacity=".7"/></g>}
                </g>;
              })}
              {Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>{
                const x=330+c*332,y=350+r*430,w=300,h=390;
                return <g key={'nexora-block-'+(r*6+c+1)}>
                  <rect x={x-7} y={y-7} width={w+14} height={h+14} rx="12" fill="#202725" stroke="#d0c39b" strokeWidth="3"/>
                  <rect x={x} y={y} width={w} height={h} rx="8" fill="#7e9870" stroke="#b9b08d" strokeWidth="5"/>
                  {r===0&&c===2?<g className="townhall-civic-plaza">
                    <rect x={x+8} y={y+8} width={w-16} height={h-16} rx="14" fill="#668d59" stroke="#d7d0a8" strokeWidth="4"/>
                    <path d={'M'+(x+24)+' '+(y+195)+'H'+(x+w-24)+' M'+(x+150)+' '+(y+24)+'V'+(y+h-24)} stroke="#d9c99c" strokeWidth="13" strokeLinecap="round" fill="none"/>
                    <path d={'M'+(x+24)+' '+(y+195)+'H'+(x+w-24)+' M'+(x+150)+' '+(y+24)+'V'+(y+h-24)} stroke="#f0e5c4" strokeWidth="2" strokeDasharray="7 9" fill="none"/>
                    {[[x+35,y+42],[x+265,y+42],[x+35,y+345],[x+265,y+345],[x+45,y+195],[x+255,y+195]].map(([tx,ty],i)=><MapTree key={'plaza-tree-'+i} x={tx} y={ty} variant={i%3} scale={0.88}/>)}
                    <rect x={x+18} y={y+18} width="264" height="354" rx="12" fill="none" stroke="#b6c98a" strokeWidth="2" strokeDasharray="5 8" opacity=".7"/>
                  </g>:<g fill="#93a983" stroke="#e0d3ac" strokeWidth="3">
                    <rect x={x+12} y={y+12} width="130" height="176" rx="8"/>
                    <rect x={x+158} y={y+12} width="130" height="176" rx="8"/>
                    <rect x={x+12} y={y+202} width="130" height="176" rx="8"/>
                    <rect x={x+158} y={y+202} width="130" height="176" rx="8"/>
                  </g>}
                  <g className={'nexora-row-buildings row-'+(r+1)}>
                    {(()=>{
                      const plans=cityBuildingPlan;
                      const labels={home:'HOME',shop:'SHOP',gunshop:'GUN SHOP',hospital:'HOSPITAL',bank:'BANK',court:'COURTHOUSE',largeHome:'LARGE RESIDENCE',police:'POLICE',townhall:'TOWN HALL',park:'PARK',club:'CLUB',casino:'CASINO',tower:'SKY TOWER',taxi:'TAXI',realtor:'REAL ESTATE',factory:'FACTORY',green:'GREEN SPACE'};
                      return <g key={'nexora-placed-block-'+(c+1)} className={'nexora-placed-block block-'+(c+1)}>
                        {plans[r][c].map((type,sector)=>({type,sector})).sort((a,b)=>(a.type==='townhall'?1:0)-(b.type==='townhall'?1:0)).map(({type,sector})=>{
                          const isTownHall=type==='townhall';
                          const px=isTownHall?x+75:x+12+(sector%2)*146;
                          const py=isTownHall?y+89:y+12+Math.floor(sector/2)*190;
                          if(type==='empty')return null;
                          return <g key={'lot-'+sector} className={'nexora-placed-lot lot-'+type} transform={'translate('+px+' '+py+')'+(isTownHall?' scale(1.25)':'')}>
                            <ellipse cx="65" cy="151" rx="54" ry="10" fill="#17231b" opacity=".32"/>
                            {(()=>{const seed=(r*13+c*7+sector*3)%4;const carColors=['#e5a13c','#3e9bc0','#c85a54','#8b70b8'];return <g className={'lot-amenities amenity-seed-'+seed}>
                              <g className="amenity-garden" transform={'translate('+(3+(seed*3)%10)+' 164)'}>
                                <ellipse cx="9" cy="22" rx="10" ry="3" fill="#263c28" opacity=".35"/>
                                <path d="M1 21L4 16H15L18 21Z" fill="#b68b61" stroke="#f1d5a5" strokeWidth="1.2"/>
                                <path d="M3 17L6 13H14L17 17Z" fill="#5b9c49"/>
                                <path d="M9 17V8" stroke="#795333" strokeWidth="2.2"/>
                                <MapTree x={9} y={7} variant={seed%3} scale={0.34}/>
                              </g>
                              <g className="amenity-parking" transform={'translate('+(26+(seed*5)%14)+' 170)'}>
                                <path d="M0 1L25 1L25 15L0 15Z" fill="#d8d1b9" opacity=".65" stroke="#fff1d2" strokeWidth="1" strokeDasharray="3 2"/>
                                <path d="M3 10L7 5H19L23 10V14H3Z" fill={carColors[seed]} stroke="#35434a" strokeWidth="1.1"/>
                                <path d="M8 5L11 2H17L20 5Z" fill="#b9e0e7" stroke="#43575d" strokeWidth=".8"/>
                                <path d="M11 3V6M17 3V6" stroke="#e9f4ed" strokeWidth=".7"/>
                                <circle cx="8" cy="14" r="2" fill="#263139"/><circle cx="19" cy="14" r="2" fill="#263139"/>
                                <path d="M5 10H21" stroke="#fff0cb" strokeWidth=".7" opacity=".8"/>
                              </g>
                              <g className="amenity-city-detail" transform={'translate('+(101-(seed*3)%9)+' 163)'}>
                                <ellipse cx="8" cy="25" rx="7" ry="2.5" fill="#263c28" opacity=".35"/>
                                <path d="M8 24V4" stroke="#4d5960" strokeWidth="2.2"/>
                                <path d="M8 5L14 2" stroke="#4d5960" strokeWidth="1.8"/>
                                <path d="M12 1Q17 -1 18 3L17 7H11Z" fill="#f3c86b" stroke="#fff0bc" strokeWidth="1"/>
                                <path className="amenity-lamp-glow" d="M11 7Q18 9 20 17Q14 14 9 17Z" fill="#ffe49a" opacity=".32"/>
                                <path d="M3 24H13" stroke="#b6a47e" strokeWidth="2"/>
                              </g>
                              <g className="amenity-leisure" transform={'translate('+(70+(seed*4)%12)+' 170)'}>
                                <ellipse cx="12" cy="15" rx="12" ry="3.5" fill="#263c28" opacity=".3"/>
                                <ellipse cx="12" cy="11" rx="10" ry="5.5" fill="#c6d6c5" stroke="#f6e8c8" strokeWidth="1.3"/>
                                <ellipse cx="12" cy="10" rx="7.5" ry="3.7" fill="#36a9cf" stroke="#e3f5ef" strokeWidth=".9"/>
                                <path className="amenity-water" d="M12 9Q9 4 12 1Q15 5 12 9Z" fill="#9cecff" stroke="#e5fbff" strokeWidth=".8"/>
                                <path d="M12 9L9 5M12 9L15 5" stroke="#d7f8ff" strokeWidth=".8"/>
                                <circle cx="12" cy="10" r="1.4" fill="#efffff"/>
                              </g>
                              <g className="amenity-bench" transform={'translate('+(45+(seed*7)%18)+' 179)'}>
                                <path d="M0 2H17V6H0Z" fill="#a96c3e" stroke="#f0c58a" strokeWidth=".8"/>
                                <path d="M2 6V10M15 6V10" stroke="#555b50" strokeWidth="1.2"/>
                                <path d="M1 1L1 -1H16V1" fill="none" stroke="#e2b27a" strokeWidth="1"/>
                              </g>
                            </g>})()}

                            {(type==='home'||type==='largeHome')&&<g className={'residential-3d residential-3d-v'+((r*7+c*3+sector)%4)} transform="translate(0 0)">
                              {(()=>{
                                const v=(r*7+c*3+sector)%4;
                                const floors=type==='largeHome'?6:4;
                                const p=[
                                  {front:'#f1eee7',side:'#9ca7a7',trim:'#ffffff',accent:'#c98755',glass:'#3986a0',roof:'#4b5861',shadow:'#27343b'},
                                  {front:'#e8e4d8',side:'#b9a47f',trim:'#fff1d8',accent:'#d7b477',glass:'#287f9e',roof:'#66727a',shadow:'#33424a'},
                                  {front:'#d9c0a1',side:'#a87955',trim:'#f5dfbd',accent:'#e39a50',glass:'#347f9b',roof:'#57545a',shadow:'#392f2c'},
                                  {front:'#eef0ed',side:'#7c8b91',trim:'#ffffff',accent:'#4d5964',glass:'#247c9f',roof:'#39434d',shadow:'#222d38'}
                                ][v];
                                const floorYs=Array.from({length:floors},(_,i)=>105-i*15);
                                return <g className="residential-architecture">
                                  <ellipse cx="65" cy="151" rx="60" ry="12" fill="#15231c" opacity=".32"/>
                                  <path d="M1 139L29 119L128 119L99 164L1 164Z" fill="#b9aa89" stroke="#f6ead3" strokeWidth="2.2"/>
                                  <path d="M5 139L29 122L124 122L97 158L5 158Z" fill="#6a9852" stroke="#d6e5ad" strokeWidth="1.5"/>
                                  <path d="M8 138L29 124L119 124L96 153L8 153Z" fill="#8bbd61" opacity=".75"/>
                                  <path d="M18 54L91 54L113 38L113 128L91 145L18 145Z" fill={p.side} stroke="#5d6665" strokeWidth="1.8"/>
                                  <path d="M18 54L91 54L91 145L18 145Z" fill={p.front} stroke="#737b78" strokeWidth="1.8"/>
                                  <path d="M91 54L113 38V128L91 145Z" fill={p.side} stroke="#5b6566" strokeWidth="1.8"/>
                                  <path d="M14 54L40 30L119 37L91 61Z" fill={p.roof} stroke="#d6cbb9" strokeWidth="2"/>
                                  <path d="M18 52L42 34L113 40L91 58Z" fill="#6d777b" stroke={p.trim} strokeWidth="1.5"/>
                                  <path d="M18 54L91 54L91 61L18 61Z" fill={p.trim}/>
                                  <path d="M91 54L113 38V45L91 61Z" fill="#e7e5dc"/>
                                  {floorYs.map((fy,i)=><g key={'res-floor-detail-'+i}>
                                    <path d={'M18 '+(fy+14)+'H91'} stroke={p.accent} strokeWidth="2.2"/>
                                    <path d={'M91 '+(fy+14)+'L113 '+(fy-2)} stroke="#f4e7d2" strokeWidth="1.5"/>
                                    {Array.from({length:3},(_,j)=><g key={'res-window-'+i+'-'+j}>
                                      <rect x={24+j*21} y={fy} width="14" height="11" rx="1.2" fill={p.glass} stroke={p.trim} strokeWidth="1.8"/>
                                      <path d={'M'+(31+j*21)+' '+fy+'v11'} stroke="#bce5e9" strokeWidth="1.2" opacity=".9"/>
                                      <path d={'M'+(24+j*21)+' '+(fy+10)+'h14'} stroke={p.shadow} strokeWidth="1"/>
                                      <path d={'M'+(94+j*5)+' '+(fy-1-j*3)+'l7 -5v10l-7 5z'} fill={p.glass} stroke={p.trim} strokeWidth="1"/>
                                    </g>)}
                                    <path d={'M20 '+(fy+13)+'H91'} stroke="#f7f0e5" strokeWidth="1.3"/>
                                    {v!==1&&<g>
                                      <path d={'M21 '+(fy+1)+'H43V'+(fy+5)+'H21Z'} fill="#d8e2df" stroke="#65777b" strokeWidth="1"/>
                                      <path d={'M21 '+(fy+5)+'V'+(fy+9)+'M43 '+(fy+5)+'V'+(fy+9)+'M21 '+(fy+9)+'H43'} stroke={p.trim} strokeWidth="1.4"/>
                                      <path d={'M25 '+(fy+3)+'h14'} stroke="#a9d8db" strokeWidth="1"/>
                                      <path d={'M23 '+(fy+1)+'q8 -5 18 0'} fill="none" stroke="#f4f4e9" strokeWidth="1.4"/>
                                      <path d={'M27 '+(fy+1)+'v-3h10v3'} fill="none" stroke="#5e7d62" strokeWidth="1"/>
                                    </g>}
                                  </g>)}
                                  {v===1&&<g>
                                    <path d="M17 58Q53 42 91 58V65Q53 49 17 65Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 73Q53 57 91 73V78Q53 62 18 78Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 88Q53 72 91 88V93Q53 77 18 93Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 103Q53 87 91 103V108Q53 92 18 108Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                  </g>}
                                  {v!==1&&floorYs.slice(0,Math.min(floors,5)).map((fy,i)=><g key={'res-balcony-'+i}>
                                    <path d={'M20 '+(fy+12)+'H46V'+(fy+17)+'H20Z'} fill="#e7e5dc" stroke="#87918c" strokeWidth="1"/>
                                    <path d={'M20 '+(fy+12)+'v-5h26v5M25 '+(fy+7)+'v5M32 '+(fy+7)+'v5M39 '+(fy+7)+'v5'} fill="none" stroke="#f7f6ed" strokeWidth="1.3"/>
                                    <path d={'M23 '+(fy+6)+'q5 -7 10 0'} fill="none" stroke="#5b9650" strokeWidth="2.5"/>
                                    <circle cx="27" cy={fy+5} r="2.2" fill="#6db64d"/>
                                  </g>)}
                                  {v===0&&<g>
                                    <path d="M48 30V17H76V30" fill="#c9824e" stroke="#f0d7b5" strokeWidth="2"/>
                                    <path d="M44 18H80V23H44Z" fill="#f3e5d0"/>
                                    <path d="M50 18V13H74V18" fill="none" stroke="#9e6843" strokeWidth="2"/>
                                    <path d="M97 30l13 -9v7l-13 9Z" fill="#b5c3c0"/>
                                  </g>}
                                  {v===2&&<g>
                                    <path d="M17 51L42 25L119 33L91 58Z" fill="#e4b77d" stroke="#fff0d6" strokeWidth="2"/>
                                    <path d="M44 29L91 33L91 39L44 35Z" fill="#a96e42"/>
                                    <path d="M49 29V45M58 30V46M67 31V47" stroke="#f6dfbd" strokeWidth="2"/>
                                  </g>}
                                  {v===3&&<g>
                                    <path d="M29 36H76V48H29Z" fill="#3c4a56" stroke="#c7d0cf" strokeWidth="1.5"/>
                                    <path d="M34 36V23H72V36" fill="none" stroke="#e6c58e" strokeWidth="3"/>
                                    <path d="M35 23H71" stroke="#f7e3b8" strokeWidth="3"/>
                                    <path d="M96 35L109 26V38L96 47Z" fill="#43525b"/>
                                  </g>}
                                  <path d="M45 145V123Q45 116 53 116H67Q75 116 75 123V145Z" fill="#4a6672" stroke="#f3e4cb" strokeWidth="2"/>
                                  <path d="M52 121H68V145H52Z" fill="#8bc3cb" stroke="#dcebe3" strokeWidth="1.2"/>
                                  <path d="M60 121V145" stroke="#d8eeee" strokeWidth="1.2"/>
                                  <path d="M40 145H81" stroke="#f7ebd5" strokeWidth="3"/>
                                  <path d="M17 146L92 146L114 130" fill="none" stroke="#f4e8d2" strokeWidth="2.5"/>
                                  <path d="M18 149L91 149L107 137" fill="none" stroke="#8c9b8a" strokeWidth="1.5"/>
                                  {[[12,133],[108,132],[24,153],[96,154],[9,91],[115,87]].map(([tx,ty],i)=><g key={'res-landscape-'+i}>
                                    <ellipse cx={tx+2} cy={ty+5} rx="8" ry="3.5" fill="#28442c" opacity=".35"/>
                                    <circle cx={tx} cy={ty} r={i<2?8:5.5} fill={i%2?'#3e8b42':'#62a94d'} stroke="#b8d78a" strokeWidth="1.3"/>
                                    <circle cx={tx-2} cy={ty-2} r={i<2?3:2} fill="#8ecf5b"/>
                                  </g>)}
                                  <g transform="translate(7 143)">
                                    <path d="M0 0L9 -7H27L34 0V8H0Z" fill={v===2?'#d9a14d':'#3e8bb2'} stroke="#35474b" strokeWidth="1"/>
                                    <path d="M9 -7L14 -12H24L27 -7Z" fill="#b7dce5" stroke="#35474b" strokeWidth="1"/>
                                    <circle cx="8" cy="8" r="3" fill="#273137"/><circle cx="27" cy="8" r="3" fill="#273137"/>
                                  </g>
                                  <g transform="translate(83 151)">
                                    <rect x="0" y="-7" width="17" height="6" rx="2" fill="#e7d6b7" stroke="#8b806d" strokeWidth="1"/>
                                    <path d="M3 -8V-12M14 -8V-12" stroke="#765c43" strokeWidth="1.2"/>
                                  </g>
                                  <path d="M13 136L13 123M117 129L117 116" stroke="#6c5844" strokeWidth="2"/>
                                  <circle cx="13" cy="121" r="3.5" fill="#5c9b4a" stroke="#c1d99a" strokeWidth="1"/>
                                  <circle cx="117" cy="114" r="3.5" fill="#5c9b4a" stroke="#c1d99a" strokeWidth="1"/>
                                </g>;
                              })()}
                            </g>}{type==='shop'&&<g className="city-store-3d">
                              <path d="M3 141L29 121H119L94 158H3Z" fill="#9b8c76" stroke="#e5d7c0" strokeWidth="2"/>
                              <path d="M8 135L31 120H116L94 143H8Z" fill="#6d9858"/>
                              <path d="M15 76H92V137H15Z" fill="#d9b995" stroke="#776657" strokeWidth="2"/>
                              <path d="M92 76L115 59V121L92 137Z" fill="#a77c62" stroke="#776657" strokeWidth="2"/>
                              <path d="M8 76L34 49H115L92 76Z" fill="#f0dfc8" stroke="#877565" strokeWidth="2"/>
                              <path d="M15 87H92V94H15Z" fill="#287e9d"/>
                              <path d="M15 115H92V122H15Z" fill="#bd7144"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#246b8d"/>
                              <path d="M92 115L115 98V106L92 122Z" fill="#a85f3a"/>
                              {Array.from({length:3},(_,i)=><g key={'store-upper-window-'+i}>
                                <rect x={22+i*22} y="98" width="15" height="14" fill="#73b9ca" stroke="#f4e6d3" strokeWidth="2"/>
                                <path d={'M'+(29+i*22)+' 98V112'} stroke="#d9eeee" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M98 97L111 87V112L98 122Z" fill="#70b6c8" stroke="#f1e4d1" strokeWidth="1.5"/>
                              <path d="M19 76L34 57H96V76Z" fill="#e9d4b8" stroke="#9c8265" strokeWidth="2"/>
                              <path d="M17 82H91L100 91V105H17Z" fill="#e9a43e" stroke="#986c3b" strokeWidth="2"/>
                              {Array.from({length:6},(_,i)=><path key={'store-awning-stripe-'+i} d={'M'+(19+i*13)+' 83V104'} stroke={i%2?'#fff0d7':'#d94c37'} strokeWidth="7"/> )}
                              <path d="M17 104H100" stroke="#f5e5c9" strokeWidth="3"/>
                              <rect x="24" y="107" width="24" height="30" fill="#4d9eae" stroke="#f0e2ca" strokeWidth="2"/>
                              <rect x="53" y="107" width="33" height="30" fill="#66b6c5" stroke="#f0e2ca" strokeWidth="2"/>
                              <path d="M36 107V137M69 107V137" stroke="#d9eeee" strokeWidth="1.5"/>
                              <path d="M53 107H86" stroke="#d9eeee" strokeWidth="1.5"/>
                              <rect x="34" y="58" width="46" height="13" rx="2" fill="#276f98" stroke="#e9c16b" strokeWidth="1.5"/>
                              <text x="57" y="67" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff4d7">STORE</text>
                              <path d="M99 100L111 91V119L99 128Z" fill="#347d9b" stroke="#e8ddca" strokeWidth="1.5"/>
                              <rect x="102" y="106" width="7" height="15" fill="#d9b87b"/>
                              <path d="M27 21L44 11H102L86 21Z" fill="#3c4650" stroke="#e8d9c2" strokeWidth="2"/>
                              <path d="M29 20V43M88 20V43" stroke="#46525b" strokeWidth="2"/>
                              <path d="M38 20L51 13L64 20L51 27Z" fill="#2b78b7" stroke="#d8e6e5" strokeWidth="1.5"/>
                              <path d="M42 19L51 15L60 19L51 24Z" fill="#8fc8e1"/>
                              <rect x="68" y="12" width="17" height="9" rx="2" fill="#737e83" stroke="#e4d9c8" strokeWidth="1.5"/>
                              <circle cx="76.5" cy="16.5" r="3" fill="#3c474c"/>
                              <path d="M8 143H98" stroke="#f2e7d2" strokeWidth="3"/>
                              {[[12,125],[108,126],[20,145],[101,145],[8,94],[113,91]].map(([tx,ty],i)=><g key={'store-landscape-'+i}>
                                <circle cx={tx} cy={ty+4} r={i<2?8:6} fill="#355b38" opacity=".35"/>
                                <circle cx={tx} cy={ty} r={i<2?8:6} fill={i%2?'#4d8847':'#659b50'} stroke="#b1ce88" strokeWidth="1.3"/>
                              </g>)}
                              <g transform="translate(9 145) scale(.34)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#278ac2" stroke="#4c5a5d" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#4c5a5d" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(77 145) scale(.34)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e5a044" stroke="#4c5a5d" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#4c5a5d" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                            </g>}{type==='gunshop'&&<g className="gun-shop-3d-reference">
                              <path d="M3 143L28 119L119 119L96 160L3 160Z" fill="#9aa78b" stroke="#e5d7bd" strokeWidth="2"/>
                              <path d="M8 139L29 119L116 119L94 151L8 151Z" fill="#668b50"/>
                              <path d="M14 137L33 119L112 119L93 143L14 143Z" fill="#414b54" stroke="#d8cbb2" strokeWidth="2"/>
                              <path d="M21 76H91V139H21Z" fill="#d8d2c5" stroke="#746f69" strokeWidth="2"/>
                              <path d="M91 76L113 61V124L91 139Z" fill="#858b91" stroke="#555f68" strokeWidth="2"/>
                              <path d="M14 76L38 51H113L91 76Z" fill="#e9e2d4" stroke="#707981" strokeWidth="2"/>
                              <path d="M21 82H91V89H21Z" fill="#c93437"/>
                              <path d="M91 82L113 67V74L91 89Z" fill="#a92631"/>
                              <path d="M21 103H91V108H21Z" fill="#c93437"/>
                              <path d="M91 103L113 88V94L91 108Z" fill="#a92631"/>
                              {Array.from({length:5},(_,i)=><g key={'gun-shop-window-'+i}>
                                <rect x={27+i*13} y="91" width="10" height="10" rx="1" fill="#438ba5" stroke="#e5e5dc" strokeWidth="1.5"/>
                                <path d={'M'+(32+i*13)+' 91V101'} stroke="#bce3e8" strokeWidth="1"/>
                              </g>)}
                              <path d="M95 91L107 82V101L95 110Z" fill="#4a8ba0" stroke="#dce4dc" strokeWidth="1.5"/>
                              <path d="M34 111H78V139H34Z" fill="#28536a" stroke="#e8dfca" strokeWidth="2"/>
                              <path d="M56 111V139M34 125H78" stroke="#8dc4d0" strokeWidth="1.5"/>
                              <path d="M17 76L38 51H113V58H38L17 83Z" fill="#d8cdb8" stroke="#7d7770" strokeWidth="1.5"/>
                              <path d="M27 67L45 49H103L91 67Z" fill="#333e4b" stroke="#b8c2c7" strokeWidth="2"/>
                              <path d="M34 64L49 53H99L87 64Z" fill="#253544"/>
                              <path d="M43 61L51 54H86L92 59L85 63H57L52 67L45 66Z" fill="#dce5e7" stroke="#83929a" strokeWidth="1.2"/>
                              <path d="M58 56L66 56L69 60L64 63L58 61Z" fill="#a9b8bd"/>
                              <circle cx="92" cy="58" r="6" fill="none" stroke="#dc4a3e" strokeWidth="2"/>
                              <path d="M92 49V54M92 62V67M83 58H88M96 58H101" stroke="#dc4a3e" strokeWidth="1.5"/>
                              <rect x="42" y="37" width="57" height="17" rx="2" fill="#263544" stroke="#bfc7c8" strokeWidth="2"/>
                              <path d="M45 40H96V51H45Z" fill="#354a5b"/>
                              <text x="70" y="49" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fff3df">GUN SHOP</text>
                              <path d="M29 79H96V85H29Z" fill="#f0e5d0"/>
                              <path d="M31 85H94V92H31Z" fill="#c83437"/>
                              {Array.from({length:6},(_,i)=><path key={'gun-awning-stripe-'+i} d={'M'+(32+i*10)+' 85v7'} stroke="#fff0d8" strokeWidth="4"/> )}
                              <path d="M3 115L24 96L48 96L27 115Z" fill="#7e8a91" stroke="#d2d7d4" strokeWidth="2"/>
                              <path d="M7 113L27 98L45 98L25 113Z" fill="#53616a"/>
                              <path d="M5 116L5 143M47 100V129M5 143L47 129" fill="none" stroke="#303e49" strokeWidth="2"/>
                              {[[12,121],[21,114],[34,112],[41,119]].map(([x,y],i)=><g key={'gun-yard-crate-'+i}>
                                <rect x={x} y={y} width="8" height="7" rx="1" fill={i%2?'#687c58':'#8c9566'} stroke="#35463b" strokeWidth="1"/>
                                <path d={'M'+x+' '+(y+3)+'h8'} stroke="#c5c39a" strokeWidth="1"/>
                              </g>)}
                              <rect x="97" y="124" width="12" height="9" rx="1" fill="#5c6b70" stroke="#c4c7bc" strokeWidth="1"/>
                              <path d="M99 124V133M105 124V133" stroke="#d5d4c7" strokeWidth="1"/>
                              {[[12,148],[109,143],[16,91],[115,99]].map(([x,y],i)=><g key={'gun-shop-shrub-'+i}>
                                <ellipse cx={x} cy={y+4} rx="7" ry="3" fill="#263d2c" opacity=".35"/>
                                <circle cx={x} cy={y} r="5" fill={i%2?'#4c8c42':'#65a34d'} stroke="#b6ce8b" strokeWidth="1"/>
                              </g>)}
                              <path d="M2 153H95" stroke="#eee3cc" strokeWidth="3"/>
                              <path d="M8 158L24 146L30 149L15 161Z" fill="#d9c7a4"/>
                              <path d="M80 145L96 134L102 137L87 150Z" fill="#d9c7a4"/>
                            </g>}
                            {type==='hospital'&&<g className="hospital-3d-reference">
                              <path d="M3 139L29 119H119L94 158H3Z" fill="#9caa88" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 132L31 119H116L94 139Z" fill="#6f985d"/>
                              <path d="M15 130L33 119L112 119L94 132Z" fill="#d8d5c9"/>
                              <path d="M20 78H91V139H20Z" fill="#e9eeee" stroke="#8a9b9e" strokeWidth="2"/>
                              <path d="M91 78L113 62V124L91 139Z" fill="#b9c9c9" stroke="#7f9699" strokeWidth="2"/>
                              <path d="M13 78L37 53H113L91 78Z" fill="#f3f4ef" stroke="#87999b" strokeWidth="2"/>
                              <path d="M20 89H91V98H20Z" fill="#53b9b8"/>
                              <path d="M20 117H91V125H20Z" fill="#55b9b7"/>
                              <path d="M91 89L113 73V82L91 98Z" fill="#3c9f9e"/>
                              <path d="M91 117L113 101V109L91 125Z" fill="#3c9f9e"/>
                              {Array.from({length:3},(_,i)=><g key={'hospital-front-window-'+i}>
                                <rect x={27+i*21} y="101" width="14" height="13" rx="1" fill="#76b9c8" stroke="#f4f4ed" strokeWidth="2"/>
                                <path d={'M'+(34+i*21)+' 101V114'} stroke="#d7e9e7" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M96 94L108 85V113L96 122Z" fill="#6faebb" stroke="#e5eeea" strokeWidth="1.5"/>
                              <path d="M35 126H77V139H35Z" fill="#5c7880" stroke="#f0f0e9" strokeWidth="2"/>
                              <path d="M56 126V139" stroke="#d6e5df" strokeWidth="2"/>
                              <path d="M35 53L55 34H96L113 53Z" fill="#dce4e1" stroke="#87999b" strokeWidth="2"/>
                              <path d="M35 53H113V60H35Z" fill="#c73d3b"/>
                              <path d="M35 60H113V65H35Z" fill="#f5f2e9"/>
                              <rect x="52" y="38" width="20" height="27" rx="2" fill="#f7f5ee" stroke="#c8d0cb" strokeWidth="1.5"/>
                              <path d="M60 42H65V49H72V54H65V61H60V54H53V49H60Z" fill="#d83f3c"/>
                              <rect x="43" y="67" width="58" height="8" rx="2" fill="#f8f2e8" stroke="#b6c3be" strokeWidth="1"/>
                              <text x="72" y="73" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#bd3937">MEDICAL CENTER</text>
                              <path d="M28 34L47 18H93L111 34Z" fill="#7b8587" stroke="#4d5b5e" strokeWidth="2"/>
                              <path d="M33 31L49 20H90L105 31Z" fill="#374c4d"/>
                              <path d="M39 30H98" stroke="#c7d0ca" strokeWidth="2"/>
                              <path d="M44 17L52 11H89L98 17" fill="none" stroke="#677477" strokeWidth="2"/>
                              <path d="M23 29L44 14H91L108 27" fill="none" stroke="#aab4ae" strokeWidth="2"/>
                              <path d="M42 25L54 16H83L95 25Z" fill="#426d65" stroke="#dfe7df" strokeWidth="1.5"/>
                              <circle cx="69" cy="21" r="8" fill="#f4f3e9" stroke="#d1d7cd" strokeWidth="1.5"/>
                              <path d="M66 16H72V19H75V23H72V26H66V23H63V19H66Z" fill="#d8403c"/>
                              <path d="M18 139H99" stroke="#e8e1ca" strokeWidth="3"/>
                              <path d="M10 119L18 112L24 118L18 126Z" fill="#4d8050"/>
                              <circle cx="17" cy="112" r="8" fill="#4e854a" stroke="#a8c77d" strokeWidth="1.5"/>
                              <path d="M102 129L111 121L118 127L111 135Z" fill="#4d8050"/>
                              <circle cx="110" cy="120" r="8" fill="#578c4e" stroke="#a8c77d" strokeWidth="1.5"/>
                              <g transform="translate(82 137) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#f5f4ed" stroke="#718186" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#dce8e7" stroke="#718186" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -18H41V-14H45V-10H41V-6H36V-10H32V-14H36Z" fill="#d93e3a"/>
                                <circle cx="18" cy="17" r="7" fill="#354248"/><circle cx="65" cy="17" r="7" fill="#354248"/>
                              </g>
                            </g>}
                            {type==='police'&&<g className="police-building-3d">
                              <path d="M3 139L28 119H119L94 158H3Z" fill="#a8ad9b" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 132L31 119H115L94 141H9Z" fill="#6e925c"/>
                              <path d="M14 128L31 117H111L94 132Z" fill="#d6d6ca"/>
                              <path d="M17 76H92V137H17Z" fill="#d9dedb" stroke="#77858a" strokeWidth="2"/>
                              <path d="M92 76L115 59V121L92 137Z" fill="#9eaaa9" stroke="#6d7d82" strokeWidth="2"/>
                              <path d="M10 76L35 51H115L92 76Z" fill="#e6e8e1" stroke="#7b8889" strokeWidth="2"/>
                              <path d="M17 87H92V94H17Z" fill="#326ca5"/>
                              <path d="M17 117H92V124H17Z" fill="#326ca5"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#285a91"/>
                              <path d="M92 117L115 100V108L92 124Z" fill="#285a91"/>
                              {Array.from({length:3},(_,i)=><g key={'police-wing-window-'+i}>
                                <rect x={23+i*22} y="99" width="15" height="14" rx="1" fill="#6ca6bd" stroke="#f0eee5" strokeWidth="2"/>
                                <path d={'M'+(30+i*22)+' 99V113'} stroke="#d9e9e7" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M97 96L110 86V113L97 123Z" fill="#6da6b9" stroke="#e5eee7" strokeWidth="1.5"/>
                              <path d="M17 76L43 48H84L92 76Z" fill="#f0f0e9" stroke="#7d898a" strokeWidth="2"/>
                              <path d="M43 48H84V136H43Z" fill="#e6e8e3" stroke="#75858a" strokeWidth="2"/>
                              <path d="M43 48H84V59H43Z" fill="#2f67a1"/>
                              <rect x="47" y="69" width="33" height="24" rx="2" fill="#245b96" stroke="#e8e8df" strokeWidth="2"/>
                              <path d="M61 73L64 78L70 79L66 84L67 90L61 87L56 90L57 84L53 79L59 78Z" fill="#f0cf69" stroke="#c49d42" strokeWidth="1"/>
                              <text x="63.5" y="101" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#244f7b">POLICE</text>
                              <rect x="49" y="108" width="29" height="29" fill="#315c7b" stroke="#e4e9e1" strokeWidth="2"/>
                              <path d="M63.5 108V137" stroke="#d4e4e3" strokeWidth="1.5"/>
                              <path d="M34 51V32L65 32" fill="none" stroke="#7b8583" strokeWidth="3"/>
                              <path d="M34 32V9" stroke="#6e7775" strokeWidth="2.5"/>
                              <path d="M35 12L55 17L35 24Z" fill="#2865a3" stroke="#d9d6c6" strokeWidth="1"/>
                              <path d="M104 58L104 25L111 18L118 25L118 56" fill="#7e8581" stroke="#4d5657" strokeWidth="2"/>
                              <path d="M111 18V5M105 15H117M107 10H115" stroke="#a9b0a9" strokeWidth="2"/>
                              <circle cx="111" cy="5" r="2" fill="#e5e3d6"/>
                              <path d="M29 139H95" stroke="#f1e8d2" strokeWidth="3"/>
                              <path d="M8 121L17 113L25 119L17 127Z" fill="#477a48"/>
                              <circle cx="16" cy="113" r="8" fill="#4d8548" stroke="#a8c77d" strokeWidth="1.5"/>
                              <path d="M101 132L111 124L119 130L111 138Z" fill="#477a48"/>
                              <circle cx="111" cy="124" r="8" fill="#568b4e" stroke="#a8c77d" strokeWidth="1.5"/>
                              <g transform="translate(7 143) scale(.38)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e9ece8" stroke="#59666a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b9d1d6" stroke="#59666a" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -18H41V-14H45V-10H41V-6H36V-10H32V-14H36Z" fill="#d93e3a"/>
                                <path d="M36 -24H45" stroke="#d33d3b" strokeWidth="4"/>
                                <circle cx="18" cy="17" r="7" fill="#354248"/><circle cx="65" cy="17" r="7" fill="#354248"/>
                              </g>
                              <g transform="translate(80 143) scale(.38)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#26394a" stroke="#59666a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8c8d4" stroke="#59666a" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -24H45" stroke="#e9eeee" strokeWidth="4"/>
                                <circle cx="18" cy="17" r="7" fill="#222b30"/><circle cx="65" cy="17" r="7" fill="#222b30"/>
                              </g>
                            </g>}
                            {type==='bank'&&<g className="city-bank-3d">
                              <path d="M2 143L29 121H119L94 160H2Z" fill="#a8b47b" stroke="#e6d9bd" strokeWidth="2"/>
                              <path d="M8 135L31 119H114L92 145H8Z" fill="#d9d0b9"/>
                              <path d="M17 77H93V139H17Z" fill="#d7c6a9" stroke="#766b68" strokeWidth="2"/>
                              <path d="M93 77L116 60V123L93 139Z" fill="#9d8b83" stroke="#665f65" strokeWidth="2"/>
                              <path d="M8 77L35 49H116L93 77Z" fill="#f2e3c9" stroke="#86796e" strokeWidth="2"/>
                              <path d="M12 72L35 47H117L95 73Z" fill="#293d59" stroke="#d6b36a" strokeWidth="4"/>
                              <path d="M15 78H95V86H15Z" fill="#e3ae3f"/>
                              <path d="M95 78L117 62V70L95 86Z" fill="#c58b32"/>
                              <path d="M17 89H93V96H17Z" fill="#294968"/>
                              <path d="M17 96H93V119H17Z" fill="#4d9db5" stroke="#f1e4ce" strokeWidth="2"/>
                              {Array.from({length:3},(_,i)=><g key={'bank-window-'+i}>
                                <path d={'M'+(23+i*22)+' 97V118'} stroke="#d7eef0" strokeWidth="2"/>
                                <path d={'M'+(25+i*22)+' 99L'+(38+i*22)+' 99'} stroke="#a9d8e0" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M93 96L116 80V103L93 119Z" fill="#315b78" stroke="#e6d8bf" strokeWidth="2"/>
                              <path d="M24 79L35 63H95V79Z" fill="#d9c6a6"/>
                              <path d="M17 82H96V93H17Z" fill="#d79b32" stroke="#775c36" strokeWidth="2"/>
                              <rect x="21" y="83" width="70" height="19" rx="2" fill="#263e5c" stroke="#e9b64c" strokeWidth="3"/>
                              <text x="56" y="97" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#ffd66b">BANK</text>
                              <path d="M27 104H36V137H27Z" fill="#e8d4b0" stroke="#9e8665" strokeWidth="1.5"/>
                              <path d="M77 104H86V137H77Z" fill="#e8d4b0" stroke="#9e8665" strokeWidth="1.5"/>
                              <path d="M24 103H39M74 103H89" stroke="#f5d99e" strokeWidth="4"/>
                              <rect x="45" y="113" width="23" height="26" rx="10" fill="#5bb2c4" stroke="#f4e5ce" strokeWidth="3"/>
                              <path d="M56.5 114V138" stroke="#d5f0ec" strokeWidth="1.5"/>
                              <path d="M41 139L71 139L78 148H34Z" fill="#d8c6a9" stroke="#8e7c68" strokeWidth="2"/>
                              <path d="M30 147H82" stroke="#f4e4c9" strokeWidth="3"/>
                              <path d="M101 104L114 95V124L101 133Z" fill="#303e55" stroke="#d2b16a" strokeWidth="2"/>
                              <circle cx="107.5" cy="113" r="8" fill="#182b42" stroke="#d4b36d" strokeWidth="2"/>
                              <circle cx="107.5" cy="113" r="4" fill="none" stroke="#d4b36d" strokeWidth="1.5"/>
                              <path d="M105 113H110M107.5 110V116" stroke="#d4b36d" strokeWidth="1.2"/>
                              <circle cx="56" cy="43" r="17" fill="#d99a25" stroke="#ffe18a" strokeWidth="3"/>
                              <circle cx="56" cy="43" r="12" fill="#f3bd42" stroke="#9b6821" strokeWidth="1.5"/>
                              <text x="56" y="51" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#80521b">$</text>
                              <path d="M39 42L39 26M73 42V25" stroke="#d8b36b" strokeWidth="3"/>
                              <path d="M39 26L28 21L39 16Z" fill="#315c91" stroke="#d9c38b" strokeWidth="1"/>
                              <path d="M73 25L84 20L73 15Z" fill="#315c91" stroke="#d9c38b" strokeWidth="1"/>
                              <path d="M25 21L37 26" stroke="#f2f0e5" strokeWidth="1.5"/>
                              <rect x="18" y="121" width="12" height="19" rx="2" fill="#2778a0" stroke="#e4d5bb" strokeWidth="1.5"/>
                              <rect x="20" y="124" width="8" height="6" fill="#9fd1d7"/>
                              <path d="M21 133H27M21 136H27" stroke="#e5c76d" strokeWidth="1.5"/>
                              <rect x="92" y="125" width="12" height="17" rx="2" fill="#2778a0" stroke="#e4d5bb" strokeWidth="1.5"/>
                              <rect x="94" y="128" width="8" height="5" fill="#9fd1d7"/>
                              {[[10,130],[111,132],[15,151],[103,151],[5,91],[119,91]].map(([tx,ty],i)=><g key={'bank-landscape-'+i}>
                                <circle cx={tx} cy={ty+4} r={i<2?8:6} fill="#345a37" opacity=".35"/>
                                <circle cx={tx} cy={ty} r={i<2?9:6} fill={i%2?'#4b8245':'#65964d'} stroke="#b3cb83" strokeWidth="1.3"/>
                              </g>)}
                            </g>}
                            {type==='court'&&<g className="courthouse-classical-3d">
                              <path d="M2 142L28 119H111L128 143L98 165H20Z" fill="#b9b1a0" stroke="#e8ddc8" strokeWidth="2"/>
                              <path d="M9 140L31 123H108L120 141L96 158H25Z" fill="#d8cbb1" stroke="#9e927e" strokeWidth="1.5"/>
                              <path d="M19 127L38 110H99L116 128L96 145H34Z" fill="#eee2c9" stroke="#b8a88d" strokeWidth="2"/>
                              <path d="M29 79L91 79L108 65V121L91 137H29Z" fill="#d8c5a6" stroke="#8e806e" strokeWidth="2"/>
                              <path d="M91 79L108 65V119L91 137Z" fill="#b39f83" stroke="#8e806e" strokeWidth="1.5"/>
                              <path d="M19 81L59 53L101 81Z" fill="#e9d8b8" stroke="#9f8d72" strokeWidth="2"/>
                              <path d="M24 78L59 56L96 78" fill="none" stroke="#fff0d4" strokeWidth="3"/>
                              <path d="M28 80H91V88H28Z" fill="#b9a17f" stroke="#8f7a60" strokeWidth="1.5"/>
                              <path d="M36 83H84L94 91H26Z" fill="#e7d5b3" stroke="#a18d6f" strokeWidth="1.5"/>
                              <path d="M35 86L87 86L87 95L35 95Z" fill="#b99f7b"/>
                              <path d="M29 94H92V132H29Z" fill="#ddc9a8" stroke="#a38f70" strokeWidth="1.5"/>
                              {Array.from({length:5},(_,i)=><g key={'court-window-'+i}>
                                <path d={'M'+(33+i*12)+' 99h7v17h-7z'} fill="#315b83" stroke="#f0dfc1" strokeWidth="1.4"/>
                                <path d={'M'+(36.5+i*12)+' 99v17'} stroke="#a8d7e8" strokeWidth="1"/>
                                <path d={'M'+(32+i*12)+' 98h9'} stroke="#f7e9d0" strokeWidth="2"/>
                              </g>)}
                              <path d="M22 79H98" stroke="#f8e9ca" strokeWidth="5"/>
                              <path d="M27 89H96" stroke="#9f8a6c" strokeWidth="2"/>
                              <path d="M24 94L100 94" stroke="#f6e8cd" strokeWidth="3"/>
                              <path d="M32 91H39V133H32ZM47 91H54V133H47ZM63 91H70V133H63ZM78 91H85V133H78Z" fill="#f3e5c9" stroke="#9e8a6d" strokeWidth="1.5"/>
                              {Array.from({length:4},(_,i)=><path key={'court-column-cap-'+i} d={'M'+(30+i*15)+' 91h11l-2 4h-7z'} fill="#fff0d4" stroke="#9e8a6d" strokeWidth="1"/>)}
                              <path d="M54 109H65V137H54Z" fill="#5a4538" stroke="#e5d2b1" strokeWidth="2"/>
                              <path d="M56 112H63V135H56Z" fill="#806047"/>
                              <circle cx="61" cy="123" r="1" fill="#eacb78"/>
                              <path d="M26 133H91V139H26ZM22 139H96V145H22ZM17 145H101V151H17Z" fill="#e8d9bd" stroke="#a9977d" strokeWidth="1.2"/>
                              <path d="M36 71H83V77H36Z" fill="#24436b" stroke="#d7bd85" strokeWidth="1.5"/>
                              <path d="M53 72L59 66L66 72L59 78Z" fill="none" stroke="#f2d36e" strokeWidth="2"/>
                              <path d="M59 66V61M55 64H63" stroke="#f2d36e" strokeWidth="1.5"/>
                              <path d="M43 52Q43 30 60 27Q77 30 77 52Z" fill="#244b80" stroke="#d6b982" strokeWidth="3"/>
                              <path d="M48 50Q48 33 60 31Q72 33 72 50" fill="none" stroke="#7ea5d0" strokeWidth="2"/>
                              <path d="M60 28V13" stroke="#d8c18d" strokeWidth="3"/>
                              <path d="M60 13L74 17L60 22Z" fill="#315c91" stroke="#e5d1a2" strokeWidth="1"/>
                              <path d="M42 54H78" stroke="#f0dfbd" strokeWidth="4"/>
                              <path d="M45 55L40 61H80L75 55Z" fill="#c6ad83" stroke="#8f7c60" strokeWidth="1.5"/>
                              <path d="M12 128L12 105M111 126L111 102" stroke="#76543c" strokeWidth="3"/>
                              {[[12,104],[111,101]].map(([x,y],i)=><g key={'court-tree-'+i}>
                                <MapTree x={x} y={y-5} variant={i%3} scale={0.78}/>
                              </g>)}
                              {[[19,151],[107,149],[29,157],[97,157]].map(([x,y],i)=><g key={'court-shrub-'+i}>
                                <ellipse cx={x} cy={y} rx="6" ry="3.5" fill="#377b40"/>
                                <circle cx={x-2} cy={y-2} r="3" fill="#6bad52"/>
                                <circle cx={x+3} cy={y-2} r="3" fill="#4b9745"/>
                              </g>)}
                              <path d="M7 120V110M115 119V109" stroke="#4d4d52" strokeWidth="2"/>
                              <circle cx="7" cy="108" r="3" fill="#ffe5a0" stroke="#ad8a4d" strokeWidth="1"/>
                              <circle cx="115" cy="107" r="3" fill="#ffe5a0" stroke="#ad8a4d" strokeWidth="1"/>
                              <path d="M7 156L20 148M101 157L116 147" stroke="#f4e7cd" strokeWidth="2"/>
                            </g>}
                            {type==='townhall'&&<g>
                              <path d="M4 132L28 112H114L91 151H4Z" fill="#c5b58c"/>
                              <path d="M23 77H92V139H23Z" fill="#e4d9bd" stroke="#8d8068" strokeWidth="2"/>
                              <path d="M92 77L111 63V125L92 139Z" fill="#a9987d"/>
                              <path d="M14 78L58 50L102 78Z" fill="#c8b58f" stroke="#87765e" strokeWidth="2"/>
                              <path d="M43 53Q58 22 73 53Z" fill="#b8c9c1" stroke="#7b8d83" strokeWidth="2"/>
                              <path d="M58 22V12" stroke="#e8d9b4" strokeWidth="3"/>
                              {Array.from({length:4},(_,i)=><g key={'column-'+i}><rect x={31+i*16} y="86" width="6" height="49" fill="#f4ead3"/><path d={'M'+(28+i*16)+' 86h12'} stroke="#a99a7d" strokeWidth="4"/></g>)}
                              <rect x="52" y="116" width="15" height="23" fill="#7d6548"/>
                            </g>}
                            {(type==='park'||type==='green')&&<g className="full-green-park-3d">
                              {/* Raised park plinth: visible side faces create a stronger isometric footprint. */}
                              <path d="M1 7L64 1L129 7V179L64 185L1 179Z" fill="#294d31" stroke="#1b3827" strokeWidth="2"/>
                              <path d="M1 169L64 175L129 169V179L64 185L1 179Z" fill="#315d37"/>
                              <path d="M129 7V169L121 174V12Z" fill="#397341" opacity=".9"/>
                              <rect x="1" y="1" width="128" height="174" rx="7" fill="#4f9b42" stroke="#d7e5a5" strokeWidth="3"/>
                              <path d="M5 88L64 42L125 88L64 166Z" fill="#75b957" opacity=".8"/>
                              <path d="M8 88L64 43L121 88L64 163Z" fill="none" stroke="#e4d4b0" strokeWidth="12" strokeLinejoin="round"/>
                              <path d="M8 88L64 43L121 88L64 163Z" fill="none" stroke="#f8edcf" strokeWidth="2" strokeLinejoin="round"/>
                              {/* Fine stone joints and planted lawn islands. */}
                              <path d="M64 45L64 161M10 88L64 129L119 88M36 65L64 86L92 65" fill="none" stroke="#c9b895" strokeWidth="1" strokeDasharray="2 5" opacity=".7"/>
                              <path d="M5 87L18 77L31 87L18 97Z M98 110L111 101L123 110L111 119Z" fill="#4a963d" stroke="#a8cb78" strokeWidth="1"/>
                              <path d="M5 87L18 77L31 87L18 97Z M98 110L111 101L123 110L111 119Z" fill="none" stroke="#d4e4a0" strokeWidth="1" strokeDasharray="2 2"/>

                              <path d="M64 42L64 12M8 88L36 109M121 88L92 109M64 163L64 133" stroke="#e4d4b0" strokeWidth="8" strokeLinecap="round"/>
                              <path d="M64 42L64 12M8 88L36 109M121 88L92 109M64 163L64 133" stroke="#f8edcf" strokeWidth="1.5" strokeDasharray="4 5"/>
                              <ellipse cx="64" cy="88" rx="23" ry="17" fill="#c9b999" stroke="#8f8067" strokeWidth="2"/>
                              <ellipse cx="64" cy="86" rx="16" ry="11" fill="#168fc0" stroke="#f4e8d0" strokeWidth="3"/>
                              <ellipse cx="64" cy="86" rx="10" ry="6" fill="#42c4dd" stroke="#b5eced" strokeWidth="1.5"/>
                              <path d="M64 83Q58 72 64 68Q70 73 64 83M64 82Q73 74 76 78Q73 85 64 82" fill="#f3fbf7" stroke="#b7e9e9" strokeWidth="1"/>
                              <path d="M64 83V71" stroke="#f6ffff" strokeWidth="2"/>
                              <path d="M64 68L61 75L67 75Z" fill="#e8ffff"/>
                              <path d="M13 44L28 32L43 44L28 56Z" fill="#9b7049" stroke="#654b35" strokeWidth="2"/>
                              <path d="M17 43L28 34L39 43V58H17Z" fill="#bd8952" stroke="#654b35" strokeWidth="1.5"/>
                              <path d="M15 43L28 29L41 43" fill="#754b2d" stroke="#e2bb79" strokeWidth="2.5"/>
                              <path d="M21 47V57M35 47V57" stroke="#f1d49b" strokeWidth="2"/>
                              <path d="M89 28L111 28L120 42L98 42Z" fill="#d7a24a" stroke="#8a6138" strokeWidth="2"/>
                              <path d="M94 26L115 26L123 39L102 39Z" fill="#e5bb62" stroke="#8a6138" strokeWidth="1.5"/>
                              <path d="M98 39V58M108 39V58M119 39V58" stroke="#4776a0" strokeWidth="2.5"/>
                              <path d="M96 48L119 48M98 54L120 54" stroke="#d84f3f" strokeWidth="2.5"/>
                              <path d="M94 25L104 16L115 25Z" fill="#e74d3e" stroke="#a73a34" strokeWidth="1.5"/>
                              <path d="M87 61L101 53L115 61L101 69Z" fill="#d5b27b" stroke="#9b7c51" strokeWidth="1.5"/>
                              <path d="M11 126L24 118L37 126L24 134Z" fill="#a5c66c" stroke="#58804a" strokeWidth="1.5"/>
                              <path d="M88 128L103 119L117 127L102 136Z" fill="#a5c66c" stroke="#58804a" strokeWidth="1.5"/>
                              {[[14,21],[43,16],[91,18],[116,19],[15,153],[110,153],[28,69],[100,99],[34,137],[92,146],[49,29],[78,151]].map(([tx,ty],i)=><g key={'park-tree-3d-'+i}>
                                <MapTree x={tx} y={ty-3} variant={i%3} scale={0.62}/>
                              </g>)}
                              {[[43,75],[83,75],[44,111],[84,112],[21,95],[108,94]].map(([bx,by],i)=><g key={'park-flowerbed-'+i}>
                                <ellipse cx={bx} cy={by} rx="9" ry="5" fill="#477a3e" stroke="#d5dca0" strokeWidth="1.2"/>
                                <circle cx={bx-4} cy={by-1} r="2" fill={i%2?'#f18ab2':'#f6d05a'}/>
                                <circle cx={bx+1} cy={by-2} r="2" fill="#fff0d0"/>
                                <circle cx={bx+5} cy={by+1} r="2" fill="#e86b85"/>
                              </g>)}
                              {[[47,58],[80,116],[31,93],[97,91]].map(([bx,by],i)=><g key={'park-bench-3d-'+i}>
                                <path d={'M'+(bx-5)+' '+by+'h10'} stroke="#744d31" strokeWidth="3.5" strokeLinecap="round"/>
                                <path d={'M'+(bx-4)+' '+(by-2)+'v5M'+(bx+4)+' '+(by-2)+'v5'} stroke="#e2c99a" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M3 9L3 166M127 9V166" stroke="#dce8c3" strokeWidth="1.5" opacity=".8"/>
                              {Array.from({length:8},(_,i)=><g key={'park-lamp-'+i}>
                                <path d={'M'+(8+i*16)+' '+(i%2?7:168)+'v-8'} stroke="#4a4b40" strokeWidth="1.5"/>
                                <circle cx={8+i*16} cy={i%2?7:160} r="2.5" fill="#fff2b0" stroke="#786c50" strokeWidth="1"/>
                              </g>)}
                            </g>}
                            {type==='taxi'&&<g className="taxi-dispatch-office-3d">
                              <path d="M3 141L29 121H118L93 158H3Z" fill="#a5ad91" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 134L31 120H113L92 143H9Z" fill="#6c9659"/>
                              <path d="M16 78H92V137H16Z" fill="#e4d4bd" stroke="#827467" strokeWidth="2"/>
                              <path d="M92 78L115 61V122L92 137Z" fill="#c6ad90" stroke="#827467" strokeWidth="2"/>
                              <path d="M9 78L34 52H115L92 78Z" fill="#f4e7d2" stroke="#92806d" strokeWidth="2"/>
                              <path d="M16 87H92V94H16Z" fill="#43a7a5"/>
                              <path d="M16 116H92V124H16Z" fill="#d2a35a"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#318c91"/>
                              <path d="M92 116L115 99V107L92 124Z" fill="#bd914f"/>
                              {Array.from({length:3},(_,i)=><g key={'taxi-office-window-'+i}>
                                <rect x={22+i*22} y="98" width="16" height="15" rx="1" fill="#78b8c5" stroke="#f4e9d8" strokeWidth="2"/>
                                <path d={'M'+(30+i*22)+' 98V113'} stroke="#d9eeee" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M98 97L111 87V114L98 124Z" fill="#76b7c1" stroke="#eee5d4" strokeWidth="1.5"/>
                              <rect x="43" y="124" width="26" height="13" fill="#58757a" stroke="#f2e7d5" strokeWidth="2"/>
                              <path d="M56 124V137" stroke="#e0e9df" strokeWidth="1.5"/>
                              <path d="M14 78L34 54H93V78Z" fill="#eadac2" stroke="#a48d70" strokeWidth="2"/>
                              <path d="M15 46L34 28H95V53H15Z" fill="#f0c044" stroke="#9e702e" strokeWidth="2"/>
                              <rect x="20" y="32" width="68" height="18" rx="2" fill="#f2bd35" stroke="#986c2b" strokeWidth="1.5"/>
                              <text x="54" y="44" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#342b1d">اداره تاکسیرانی</text>
                              <path d="M25 53H88" stroke="#f8e6b5" strokeWidth="3"/>
                              <path d="M32 18V69" stroke="#776b50" strokeWidth="2"/>
                              <path d="M34 20L52 26L34 33Z" fill="#fff" stroke="#b8b2a1" strokeWidth="1"/>
                              <path d="M34 25H52" stroke="#23945a" strokeWidth="3"/>
                              <path d="M34 31H52" stroke="#d34a43" strokeWidth="3"/>
                              <path d="M32 20L32 32" stroke="#d6d1c5" strokeWidth="1"/>
                              <rect x="35" y="12" width="24" height="10" rx="2" fill="#5f6b6d" stroke="#ded5c2" strokeWidth="1.5"/>
                              <circle cx="47" cy="17" r="3" fill="#39484a"/>
                              <path d="M72 18L85 11L98 18L85 25Z" fill="#2d78b5" stroke="#e0e8df" strokeWidth="1.5"/>
                              <path d="M76 17L85 13L93 17L84 22Z" fill="#8bc5df"/>
                              <path d="M5 145H97" stroke="#eee3ce" strokeWidth="3"/>
                              {[[14,119],[108,126],[20,145],[101,145],[10,91],[112,91]].map(([tx,ty],i)=><g key={'taxi-landscape-'+i}>
                                <circle cx={tx} cy={ty+5} r="7" fill="#365b37" opacity=".3"/>
                                <circle cx={tx} cy={ty} r={i<2?9:6} fill={i%2?'#4b8548':'#61964e'} stroke="#b2cc87" strokeWidth="1.3"/>
                                <circle cx={tx-2} cy={ty-3} r="2.5" fill="#91b96b"/>
                              </g>)}
                              <path d="M7 139L29 122H41L24 148Z" fill="#d7d0c0"/>
                              <path d="M79 141L98 124H113L97 149Z" fill="#d7d0c0"/>
                              <g transform="translate(14 145) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#f0bf35" stroke="#62543a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8d1d8" stroke="#62543a" strokeWidth="2"/>
                                <rect x="34" y="-25" width="13" height="5" rx="1" fill="#f7dc6d"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(72 145) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e9b72e" stroke="#62543a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8d1d8" stroke="#62543a" strokeWidth="2"/>
                                <rect x="34" y="-25" width="13" height="5" rx="1" fill="#f7dc6d"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                            </g>}
                            {type==='realtor'&&<g className="realtor-office-3d">
                              <path d="M5 140L30 121H116L92 157H5Z" fill="#b9a98d" stroke="#e5d7bd" strokeWidth="2"/>
                              <path d="M10 133L31 120H113L92 141H10Z" fill="#d9d4c7"/>
                              <path d="M17 76H91V137H17Z" fill="#d8c6ae" stroke="#776b61" strokeWidth="2"/>
                              <path d="M91 76L113 60V122L91 137Z" fill="#b58a68" stroke="#776b61" strokeWidth="2"/>
                              <path d="M10 76L34 51H113L91 76Z" fill="#f1e4d3" stroke="#88776b" strokeWidth="2"/>
                              <path d="M17 85H91V93H17Z" fill="#236fa7"/>
                              <path d="M17 115H91V123H17Z" fill="#df8741"/>
                              <path d="M91 85L113 69V77L91 93Z" fill="#1e5c92"/>
                              <path d="M91 115L113 99V107L91 123Z" fill="#c76f34"/>
                              <rect x="24" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <rect x="46" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <rect x="68" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <path d="M32 98V113M54 98V113M76 98V113" stroke="#d7eef0" strokeWidth="1.5"/>
                              <rect x="43" y="124" width="24" height="13" fill="#355d72" stroke="#f1e6d5" strokeWidth="2"/>
                              <path d="M55 124V137" stroke="#dce8df" strokeWidth="1.5"/>
                              <path d="M14 76L30 59H95V76Z" fill="#f5eee2" stroke="#a78b6c" strokeWidth="2"/>
                              <path d="M20 78L20 53L38 35L58 53V78Z" fill="#2d78ad" stroke="#f2d18a" strokeWidth="3"/>
                              <path d="M16 53L38 30L61 53" fill="none" stroke="#f1b94c" strokeWidth="6" strokeLinejoin="round"/>
                              <rect x="24" y="56" width="29" height="19" rx="2" fill="#2373aa" stroke="#f7cf69" strokeWidth="3"/>
                              <text x="38.5" y="70" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#fff4d5">املاک</text>
                              <path d="M22 80H87" stroke="#f4bd4c" strokeWidth="5"/>
                              <rect x="26" y="79" width="60" height="17" rx="2" fill="#2373aa" stroke="#f5d078" strokeWidth="2"/>
                              <text x="56" y="86" textAnchor="middle" fontSize="5.8" fontWeight="bold" fill="#fff">مشاور املاک</text>
                              <text x="56" y="93" textAnchor="middle" fontSize="4.7" fontWeight="bold" fill="#ffe18b">REAL ESTATE</text>
                              <path d="M96 98L109 89V111L96 120Z" fill="#2773a5" stroke="#e8d9bf" strokeWidth="2"/>
                              <path d="M99 103L104 99L109 103L104 107Z" fill="#f3c35b"/>
                              <rect x="31" y="18" width="26" height="14" rx="2" fill="#6c7780" stroke="#e8dfd1" strokeWidth="2"/>
                              <circle cx="44" cy="25" r="5" fill="#414b53" stroke="#d7d9d3" strokeWidth="1.5"/>
                              <path d="M40 25H48M44 21V29" stroke="#b8c2c1" strokeWidth="1"/>
                              <path d="M71 23L83 15L96 23L84 31Z" fill="#2d77b5" stroke="#dce8e7" strokeWidth="1.5"/>
                              <path d="M75 22L83 17L90 22L82 27Z" fill="#8bc5df"/>
                              <path d="M10 142H94" stroke="#f4ead8" strokeWidth="3"/>
                              {[[15,119],[105,126],[20,145],[101,145]].map(([tx,ty],i)=><g key={'realtor-landscape-'+i}>
                                <circle cx={tx} cy={ty+5} r="7" fill="#365b37" opacity=".3"/>
                                <circle cx={tx} cy={ty} r="7" fill={i%2?'#4c8546':'#61944e'} stroke="#a8c77d" strokeWidth="1.3"/>
                              </g>)}
                              <g transform="translate(7 146) scale(.31)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#2889c5" stroke="#52636a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#52636a" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(78 146) scale(.31)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e7a5d1" stroke="#52636a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#52636a" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <path d="M5 148L17 140L27 148" fill="none" stroke="#e8dfcc" strokeWidth="2"/>
                            </g>}
                            {type==='factory'&&<g className="factory-animated-visual">
                              <path d="M9 132L30 113H112L91 150H9Z" fill="#aeb49e"/>
                              <path d="M24 80L48 62V79L70 62V79L91 62V139H24Z" fill="#8a9690" stroke="#d7d8c6" strokeWidth="3"/>
                              <path d="M34 62V35H48V62M77 62V27H91V62" fill="#687c7a" stroke="#d7d8c6" strokeWidth="3"/>
                              <g className="factory-smoke" fill="#d9dfd6" pointerEvents="none">
                                <circle className="smoke-puff smoke-puff-one" cx="41" cy="31" r="5"/>
                                <circle className="smoke-puff smoke-puff-two" cx="84" cy="23" r="4.5"/>
                                <circle className="smoke-puff smoke-puff-three" cx="45" cy="25" r="3.5"/>
                              </g>
                              <rect x="37" y="98" width="17" height="22" fill="#385a61"/>
                              <rect x="65" y="98" width="17" height="22" fill="#385a61"/>
                              <path d="M24 83H91" stroke="#e0b85d" strokeWidth="4"/>
                            </g>}
                            {type==='club'&&<g className="nightclub-3d-reference" transform="translate(0 -25) scale(1 1.17)">
                              <path d="M1 143L26 119H119L96 160H1Z" fill="#343a48" stroke="#b8a9b5" strokeWidth="2"/>
                              <path d="M7 139L29 119H113L91 151H7Z" fill="#343b43" stroke="#d4c7b7" strokeWidth="1.5"/>
                              <path d="M14 135L35 115H108L88 146H14Z" fill="#303345" stroke="#c6a9c2" strokeWidth="2"/>
                              <path d="M22 75Q22 52 43 48L85 48L101 61V126L83 139H27Q20 135 20 124Z" fill="#252c48" stroke="#e0b2d7" strokeWidth="2.5"/>
                              <path d="M22 75Q22 55 42 51L63 51V125Q63 136 52 136H28Q20 132 20 122Z" fill="#203d59" stroke="#c77ce7" strokeWidth="2"/>
                              <path d="M63 51H86L101 62V124L84 137H63Z" fill="#172944" stroke="#b87be2" strokeWidth="2"/>
                              <path d="M27 81Q28 62 44 59H59V123Q59 131 51 131H31Q26 128 26 120Z" fill="#275b7b" stroke="#7ee5f2" strokeWidth="1.5"/>
                              <path d="M31 83Q33 66 46 64H57V121Q57 127 50 127H34Z" fill="#326c8d"/>
                              <path d="M64 59H83L96 68V119L82 130H64Z" fill="#263e61" stroke="#8fd7e9" strokeWidth="1.5"/>
                              <path d="M29 91Q43 84 58 91M29 108Q43 101 58 108M66 91H94M66 109H94" stroke="#a8e7f2" strokeWidth="1.4" opacity=".8"/>
                              {Array.from({length:6},(_,i)=><g key={'club-dancer-'+i}>
                                <circle cx={33+i*9} cy={105+(i%2)*3} r="2.1" fill="#16182a"/>
                                <path d={'M'+(33+i*9)+' '+(108+(i%2)*3)+'v9m0 -6l-3 4m3 -4l3 3m-3 3l-2 5m2 -5l3 5'} stroke="#17172a" strokeWidth="2" strokeLinecap="round"/>
                              </g>)}
                              <path d="M18 72Q18 47 43 43H84Q105 44 107 65" fill="none" stroke="#e94de9" strokeWidth="5"/>
                              <path d="M18 72Q18 47 43 43H84Q105 44 107 65" fill="none" stroke="#ffb5ff" strokeWidth="1.4"/>
                              <path d="M21 123H102" stroke="#ed4be9" strokeWidth="4"/>
                              <path d="M29 48L47 31H94L106 45L91 60H45Z" fill="#202a45" stroke="#d6b1d5" strokeWidth="2"/>
                              <path d="M42 43L53 33H91L100 44L88 54H48Z" fill="#252d4a"/>
                              <path d="M54 31L61 21H94L104 32L94 43H58Z" fill="#293451" stroke="#a879c8" strokeWidth="1.5"/>
                              <path d="M77 26H102L111 36L101 47H78Z" fill="#242b47" stroke="#e9b5e5" strokeWidth="2"/>
                              <path d="M83 31H106L111 37L103 45H83Z" fill="#302b50"/>
                              <path d="M84 34L94 30L101 34L94 40Z" fill="none" stroke="#f04bea" strokeWidth="2"/>
                              <path d="M90 29L96 40L102 29" fill="none" stroke="#ff73f4" strokeWidth="2"/>
                              <path d="M91 41H108" stroke="#f65cf0" strokeWidth="2"/>
                              <text x="94" y="52" textAnchor="middle" fontSize="10" fontWeight="900" fill="#ff75f4" stroke="#8b329b" strokeWidth=".5">CLUB</text>
                              <path d="M72 138H96V151H72Z" fill="#a62f49" stroke="#e9c3a0" strokeWidth="1.5"/>
                              <path d="M77 138V151M84 138V151M91 138V151" stroke="#f2d6c5" strokeWidth="1"/>
                              <path d="M75 137L85 127L96 137" fill="#f3d9b4" stroke="#c9a477" strokeWidth="1.5"/>
                              <path d="M12 132L12 107M112 132L112 104" stroke="#74553c" strokeWidth="3"/>
                              <path d="M12 108Q-1 99 4 91Q12 96 14 103Q17 91 26 91Q25 102 15 108Q26 105 29 113Q19 116 12 108" fill="#37935d" stroke="#21694b" strokeWidth="1"/>
                              <path d="M112 105Q99 96 103 87Q112 93 114 100Q119 87 127 89Q125 100 115 106Q126 103 129 111Q119 114 112 105" fill="#37935d" stroke="#21694b" strokeWidth="1"/>
                              {[[17,140],[106,139],[39,147],[59,146]].map(([x,y],i)=><g key={'club-shrub-'+i}>
                                <circle cx={x} cy={y} r="5" fill="#34794a"/><circle cx={x-2} cy={y-2} r="3" fill="#69b65b"/>
                              </g>)}
                              {[[10,119],[108,120],[31,151],[101,151]].map(([x,y],i)=><g key={'club-lamp-'+i}>
                                <path d={'M'+x+' '+y+'v-12'} stroke="#3b3e4c" strokeWidth="2"/>
                                <circle cx={x} cy={y-13} r="2.8" fill="#fff0b0" stroke="#c8a86d" strokeWidth="1"/>
                              </g>)}
                              {/* Added upper storey bands and layered violet/blue neon trim. */}
                              <path d="M24 78H99M24 98H99M24 118H99" stroke="#8c4cff" strokeWidth="2.8" opacity=".92"/>
                              <path d="M25 79H98M25 99H98M25 119H98" stroke="#4bdcff" strokeWidth="1.1" opacity=".95"/>
                              <path d="M20 74Q20 50 43 46H84Q103 47 105 67" fill="none" stroke="#a34dff" strokeWidth="3.5" opacity=".95"/>
                              <path d="M22 135H101" stroke="#36cfff" strokeWidth="3.2" opacity=".95"/>
                              {Array.from({length:4},(_,i)=><g key={'club-extra-floor-'+i}>
                                <rect x={31+i*16} y={65+(i%2)*2} width="8" height="9" rx="1" fill="#80dfff" opacity=".9"/>
                                <rect x={31+i*16} y={86+(i%2)*2} width="8" height="9" rx="1" fill="#a77aff" opacity=".92"/>
                              </g>)}
                              <path d="M20 70L14 76V126M102 68L109 74V122" fill="none" stroke="#35cfff" strokeWidth="2.5" opacity=".9"/>
                              <path d="M24 143H98" stroke="#bd5cff" strokeWidth="3" opacity=".95"/>
                            </g>}
                            {type==='casino'&&<g className="casino-tower-3d" transform="translate(0 -24) scale(1 1.16)">
                              <path d="M1 146L28 119H119L96 163H1Z" fill="#39433d" stroke="#c6a45e" strokeWidth="2"/>
                              <path d="M8 142L31 121H113L92 154H8Z" fill="#344c3c" stroke="#7d9a57" strokeWidth="2"/>
                              <path d="M14 137L34 119H109L91 148H14Z" fill="#252c43" stroke="#e9b64d" strokeWidth="2"/>
                              <path d="M34 47Q34 34 47 34H79Q93 34 93 48V121Q93 137 79 137H47Q33 137 33 121Z" fill="#17264b" stroke="#e6a936" strokeWidth="3"/>
                              <path d="M93 48L109 37V115L93 130Z" fill="#151f3e" stroke="#b77c2c" strokeWidth="2"/>
                              <path d="M39 49Q39 40 48 40H78Q87 40 87 49V122Q87 130 78 130H48Q39 130 39 122Z" fill="#243f70"/>
                              <path d="M40 57H87M40 80H87M40 103H87M40 124H87" stroke="#e7ad3f" strokeWidth="3.5"/>
                              {Array.from({length:5},(_,i)=><g key={'casino-window-column-'+i}>
                                <path d={'M'+(44+i*9)+' 58V76M'+(44+i*9)+' 82V99M'+(44+i*9)+' 105V121'} stroke="#76c5e0" strokeWidth="4" opacity=".9"/>
                                <path d={'M'+(45+i*9)+' 58V76M'+(45+i*9)+' 82V99M'+(45+i*9)+' 105V121'} stroke="#d7f0f3" strokeWidth="1" opacity=".8"/>
                              </g>)}
                              <path d="M28 66Q16 72 16 88V119Q16 132 30 136" fill="none" stroke="#eab545" strokeWidth="7"/>
                              <path d="M28 66Q16 72 16 88V119Q16 132 30 136" fill="none" stroke="#fff0a0" strokeWidth="1.8"/>
                              <path d="M88 66Q103 70 103 88V113" fill="none" stroke="#eab545" strokeWidth="6"/>
                              <path d="M31 38Q31 27 44 27H82Q96 27 96 40V48H31Z" fill="#1d315d" stroke="#f0c04e" strokeWidth="3"/>
                              <path d="M40 29H87V37H40Z" fill="#31518a"/>
                              <circle cx="64" cy="33" r="10" fill="#dcae45" stroke="#fff0a2" strokeWidth="2"/>
                              <text x="64" y="37" textAnchor="middle" fontSize="12" fontWeight="900" fill="#273455">♠</text>
                              <path d="M57 27V10M64 27V3M71 27V13" stroke="#f6c64e" strokeWidth="2.5" strokeLinecap="round"/>
                              <circle cx="64" cy="3" r="2" fill="#fff3ac"/>
                              <path d="M23 118Q23 105 36 105H91Q105 105 105 119V139H23Z" fill="#272b4a" stroke="#edb642" strokeWidth="3"/>
                              <path d="M27 117Q27 109 38 109H89Q101 109 101 119V124H27Z" fill="#4a2867" stroke="#f079d9" strokeWidth="2"/>
                              <path d="M29 123H100" stroke="#ff9ce8" strokeWidth="2"/>
                              <path d="M27 126H101V139H27Z" fill="#dca73c" stroke="#fff0a0" strokeWidth="2"/>
                              <rect x="34" y="127" width="60" height="10" rx="3" fill="#35204f" stroke="#f18ee7" strokeWidth="1.5"/>
                              <text x="64" y="135" textAnchor="middle" fontSize="8" fontWeight="900" fill="#ffe17b">CASINO</text>
                              <path d="M39 109L46 99L54 108L62 97L70 108L78 99L88 109" fill="#fff0d6" stroke="#d9a83d" strokeWidth="1.5"/>
                              <path d="M45 103L50 98L55 103L50 108Z" fill="#d94758"/><path d="M59 103L64 98L69 103L64 108Z" fill="#f3f0e5"/><path d="M73 103L78 98L83 103L78 108Z" fill="#25354e"/>
                              <path d="M42 139H86V151H42Z" fill="#e7b44a" stroke="#fff0a0" strokeWidth="2"/>
                              <path d="M47 140V151M56 140V151M65 140V151M74 140V151M83 140V151" stroke="#694a2d" strokeWidth="2"/>
                              <path d="M53 151L64 160L75 151" fill="#b83242" stroke="#f5d477" strokeWidth="2"/>
                              <path d="M27 50Q27 43 35 40L42 39" fill="none" stroke="#f4c85a" strokeWidth="4"/>
                              <path d="M90 41L101 33" stroke="#f4c85a" strokeWidth="4"/>
                              {[[15,129],[112,128],[20,148],[105,148]].map(([x,y],i)=><g key={'casino-palm-'+i}>
                                <path d={'M'+x+' '+(y+10)+'l-1 -13'} stroke="#80613b" strokeWidth="3"/>
                                <path d={'M'+(x-10)+' '+(y-2)+'q8 -12 12 0q8 -13 12 0q-10 -4 -12 5q-5 -7 -12 -5'} fill="#4d9b43" stroke="#2e6e3c" strokeWidth="1"/>
                              </g>)}
                              {[[10,136],[115,137]].map(([x,y],i)=><g key={'casino-fountain-'+i} className="casino-fountain-water">
                                <ellipse cx={x} cy={y+5} rx="10" ry="5" fill="#6aa8c2" stroke="#e4d8ba" strokeWidth="2"/>
                                <path d={'M'+x+' '+y+'q-4 -9 0 -12q4 5 0 12'} fill="none" stroke="#8be5fa" strokeWidth="2"/>
                              </g>)}
                              {[[28,153],[96,153],[13,115],[113,115]].map(([x,y],i)=><g key={'casino-light-'+i}>
                                <path d={'M'+x+' '+y+'v-10'} stroke="#333b48" strokeWidth="2"/>
                                <circle cx={x} cy={y-11} r="3" fill="#ffe58b" stroke="#fff4c4" strokeWidth="1"/>
                              </g>)}
                              <path d="M4 157H97" stroke="#eee0bf" strokeWidth="3"/>
                              {/* Two additional illuminated casino levels and neon edge lighting. */}
                              <path d="M36 64H91M36 84H91M36 105H91" stroke="#8e4cff" strokeWidth="2.8" opacity=".95"/>
                              <path d="M37 66H90M37 86H90M37 107H90" stroke="#39cfff" strokeWidth="1.2" opacity=".98"/>
                              {Array.from({length:5},(_,i)=><g key={'casino-neon-window-'+i}>
                                <rect x={43+i*9} y="67" width="4" height="11" rx="1" fill="#7ce7ff"/>
                                <rect x={43+i*9} y="88" width="4" height="11" rx="1" fill="#c17aff"/>
                              </g>)}
                              <path d="M29 52Q25 55 25 68V119Q25 132 34 137M96 51Q105 57 105 70V117" fill="none" stroke="#a44dff" strokeWidth="3" opacity=".95"/>
                              <path d="M20 116H108" stroke="#38d7ff" strokeWidth="3" opacity=".95"/>
                              <path d="M23 145H101" stroke="#b65cff" strokeWidth="3.5" opacity=".95"/>
                              <path d="M31 39H96" stroke="#43dfff" strokeWidth="2.5" opacity=".9"/>
                            </g>}
                            {type==='tower'&&<g className="mf-skyscraper-3d">
                              {/* Deep podium and cast shadow */}
                              <path d="M3 145L31 119H120L96 164H3Z" fill="#192b31" opacity=".55"/>
                              <path d="M7 139L31 119H116L94 151H7Z" fill="#687c79" stroke="#d7d1b7" strokeWidth="2"/>
                              <path d="M13 134L34 113H111L91 145H13Z" fill="#9ba99d" stroke="#e5ddc5" strokeWidth="2"/>
                              <path d="M19 126L39 108H103L85 137H19Z" fill="#354d55" stroke="#c6d6d1" strokeWidth="2"/>
                              {/* Main tower: front face, right side and roof */}
                              <path d="M39 44L91 44L91 125L39 125Z" fill="#397b8a" stroke="#d8e6df" strokeWidth="2"/>
                              <path d="M91 44L108 32L108 113L91 125Z" fill="#214d5c" stroke="#9bb9b8" strokeWidth="2"/>
                              <path d="M29 44L48 25L108 25L91 44Z" fill="#b9d1c9" stroke="#e2ece2" strokeWidth="2"/>
                              <path d="M48 25L108 25L108 32L48 32Z" fill="#6d9ba0"/>
                              {/* Stepped crown and rooftop mechanical penthouse */}
                              <path d="M47 25V15L57 7H83L92 15V25Z" fill="#477d89" stroke="#d8e6df" strokeWidth="2"/>
                              <path d="M57 15H83V25H57Z" fill="#83b5b7"/>
                              <path d="M67 7V-2M72 7V-8" stroke="#c8d8cf" strokeWidth="2"/>
                              <circle cx="72" cy="-9" r="2" fill="#f3d48b"/>
                              <path d="M39 48L91 48M39 64L91 64M39 80L91 80M39 96L91 96M39 112L91 112" stroke="#c4e0dc" strokeWidth="2" opacity=".85"/>
                              <path d="M91 48L108 36M91 64L108 52M91 80L108 68M91 96L108 84M91 112L108 100" stroke="#86b4b8" strokeWidth="1.8"/>
                              {/* Repeating glazed window bays */}
                              {Array.from({length:5},(_,i)=><g key={'tower-floor-'+i}>
                                <path d={'M'+(44+i*9)+' 51V61M'+(44+i*9)+' 67V77M'+(44+i*9)+' 83V93M'+(44+i*9)+' 99V109'} stroke="#a9dce2" strokeWidth="4"/>
                                <path d={'M'+(45+i*9)+' 51V61M'+(45+i*9)+' 67V77M'+(45+i*9)+' 83V93M'+(45+i*9)+' 99V109'} stroke="#e3f3eb" strokeWidth="1" opacity=".8"/>
                              </g>)}
                              <path d="M39 44V125M91 44V125" stroke="#e1e9dd" strokeWidth="2"/>
                              <path d="M98 41V119" stroke="#8ab7b9" strokeWidth="1.5" opacity=".8"/>
                              {/* Illuminated crown band and corner highlights */}
                              <path d="M38 43H92" stroke="#f0d58f" strokeWidth="3"/>
                              <path d="M39 122H91L103 114" fill="none" stroke="#f0d58f" strokeWidth="3"/>
                              {/* Podium glazing and grand entrance */}
                              <path d="M27 126L43 110H91L78 132H27Z" fill="#254b58" stroke="#d6e0d2" strokeWidth="1.5"/>
                              <path d="M34 124L45 113H55L47 126Z" fill="#9bd1d4"/>
                              <path d="M58 126L67 113H78L70 126Z" fill="#8bc3cc"/>
                              <path d="M79 126L87 113H94L87 126Z" fill="#6ba6b3"/>
                              <path d="M51 127L61 115H73L65 130Z" fill="#172f3b" stroke="#e6d9b8" strokeWidth="1.5"/>
                              <path d="M47 132L65 132L72 139H40Z" fill="#d9c9a8" stroke="#8d8d78" strokeWidth="1.5"/>
                              <path d="M30 141H96" stroke="#f1e4c5" strokeWidth="3"/>
                              {/* Architectural lighting */}
                              <path d="M36 47V119M94 45L105 37V110" stroke="#f5d58b" strokeWidth="1.5" opacity=".8"/>
                              <circle cx="45" cy="134" r="2" fill="#ffe5a0"/>
                              <circle cx="84" cy="134" r="2" fill="#ffe5a0"/>
                            </g>}
                            <text x="65" y="169" textAnchor="middle" fontSize="10" fontWeight="bold" letterSpacing=".6" fill="#f5edda" stroke="#26352a" strokeWidth="2" paintOrder="stroke">{labels[type]}</text>
                          </g>;
                        })}
                        <g transform={'translate('+(x+8)+' '+(y-25)+')'}>
                          <rect width="100" height="22" rx="8" fill="#14251f" stroke="#dfc28c" strokeWidth="2"/>
                          <text x="50" y="15" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#fff0cc">{c+1}-{r+1}</text>
                        </g>
                      </g>;
                    })()}
                  </g>
                  {!(r===0&&c===2)&&<g className="block-internal-alleys">
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="#303936" strokeWidth="14"/>
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="url(#nc-asphalt-grain)" strokeWidth="10" opacity=".62" pointerEvents="none"/>
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="#c9bd99" strokeWidth="1.8" strokeDasharray="9 10" opacity=".85"/>
                  </g>}
                </g>;
              }))}
              {Array.from({length:5},(_,i)=>{
                const y=350+i*430+390;
                return <g key={'nexora-cross-street-'+i}>
                  <rect x="270" y={y} width="2060" height="40" fill="#252d2a"/>
                  <rect x="270" y={y+1} width="2060" height="38" fill="url(#nc-asphalt-grain)" opacity=".76" pointerEvents="none"/>
                  <path d={'M285 '+(y+20)+'H2315'} stroke="#c8bc98" strokeWidth="2" strokeDasharray="18 22" opacity=".7"/>
                </g>;
              })}
              {Array.from({length:5},(_,i)=>{
                const x=330+i*332+300;
                return <g key={'nexora-side-street-'+i}>
                  <rect x={x} y="300" width="32" height="2640" fill="#252d2a"/>
                  <rect x={x+1} y="300" width="30" height="2640" fill="url(#nc-asphalt-grain)" opacity=".76" pointerEvents="none"/>
                  <path d={'M'+(x+16)+' 310V2930'} stroke="#c8bc98" strokeWidth="2" strokeDasharray="18 22" opacity=".7"/>
                </g>;
              })}
            </g>
            <g className="city-curb-network" pointerEvents="none" opacity=".78">
              {Array.from({length:7},(_,i)=>{
                const x=300+i*332;
                return <path key={'nexora-curb-v-'+i} d={'M'+x+' 320V2880'} stroke="#bdb28f" strokeWidth="3"/>;
              })}
              {Array.from({length:7},(_,i)=>{
                const y=320+i*430;
                return <path key={'nexora-curb-h-'+i} d={'M300 '+y+'H2300'} stroke="#bdb28f" strokeWidth="3"/>;
              })}
            </g>
          </g>
          <path d="M470 105 Q650 55 820 105 Q1010 50 1190 95 Q1380 45 1570 100 Q1770 55 1940 120 Q2290 170 2440 470 Q2500 650 2450 850 Q2510 1040 2455 1240 Q2510 1450 2450 1660 Q2500 1880 2440 2070 Q2500 2320 2350 2580 Q2240 2800 1980 2920 Q1780 3020 1570 2990 Q1350 3080 1160 3015 Q950 3090 770 3015 Q500 3060 290 2860 Q95 2670 145 2420 Q80 2200 140 1990 Q80 1780 140 1570 Q75 1360 135 1150 Q70 920 150 710 Q120 420 300 230 Q380 145 470 105Z" fill="none" stroke="#e8d5a6" strokeWidth="48" strokeLinejoin="round" opacity=".96" pointerEvents="none"/>
          <path d="M470 105 Q650 55 820 105 Q1010 50 1190 95 Q1380 45 1570 100 Q1770 55 1940 120 Q2290 170 2440 470 Q2500 650 2450 850 Q2510 1040 2455 1240 Q2510 1450 2450 1660 Q2500 1880 2440 2070 Q2500 2320 2350 2580 Q2240 2800 1980 2920 Q1780 3020 1570 2990 Q1350 3080 1160 3015 Q950 3090 770 3015 Q500 3060 290 2860 Q95 2670 145 2420 Q80 2200 140 1990 Q80 1780 140 1570 Q75 1360 135 1150 Q70 920 150 710 Q120 420 300 230 Q380 145 470 105Z" fill="url(#nc-sand)" stroke="#f5e4b7" strokeWidth="28"/>
          <path d="M470 145 Q650 95 820 145 Q1010 90 1190 135 Q1380 85 1570 140 Q1770 95 1940 160 Q2250 205 2400 480 Q2460 650 2410 850 Q2470 1040 2415 1240 Q2470 1450 2410 1660 Q2460 1880 2400 2070 Q2460 2320 2310 2560 Q2200 2760 1960 2880 Q1780 2980 1570 2950 Q1350 3040 1160 2965 Q950 3015 770 2965 Q520 3000 330 2820 Q145 2640 190 2420 Q135 2200 190 1990 Q135 1780 190 1570 Q130 1360 185 1150 Q125 920 200 710 Q175 440 330 270 Q400 185 470 145Z" fill="url(#nc-land)" stroke="#c6ad79" strokeWidth="9"/>
          <g clipPath="url(#nc-island-clip)">
            <rect x="120" y="80" width="2400" height="3000" fill="url(#nc-land)"/>
            <path d="M260 280H2340V2920H260Z" fill="#6f8964" opacity=".38"/>
            <rect x="260" y="280" width="2080" height="2640" rx="34" fill="#252d2a" stroke="#c9b783" strokeWidth="10"/>
            <rect x="284" y="304" width="2032" height="2592" rx="23" fill="#3c4640" stroke="#9b987b" strokeWidth="5"/>
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#171e1d" strokeWidth="54"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#515b54" strokeWidth="43"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" fill="none" stroke="url(#nc-asphalt-grain)" strokeWidth="40" opacity=".72" pointerEvents="none"/>
              <rect x="300" y="320" width="2000" height="2560" rx="18" stroke="#c5b990" strokeWidth="2.5" strokeDasharray="18 22" opacity=".72"/>
            </g>
            <g>
              {Array.from({length:6},(_,i)=>{
                const x=330+i*332, y=350;
                return <g key={'nexora-main-column-'+i}>
                  {i>0&&<g><rect x={x-32} y="320" width="32" height="2560" fill="#252d2a"/><path d={'M'+(x-16)+' 340V2860'} stroke="#c4b990" strokeWidth="2" strokeDasharray="15 22" opacity=".7"/></g>}
                </g>;
              })}
              {Array.from({length:6},(_,r)=>Array.from({length:6},(_,c)=>{
                const x=330+c*332,y=350+r*430,w=300,h=390;
                return <g key={'nexora-block-'+(r*6+c+1)}>
                  <rect x={x-7} y={y-7} width={w+14} height={h+14} rx="12" fill="#202725" stroke="#d0c39b" strokeWidth="3"/>
                  <rect x={x} y={y} width={w} height={h} rx="8" fill="#7e9870" stroke="#b9b08d" strokeWidth="5"/>
                  {r===0&&c===2?<g className="townhall-civic-plaza">
                    <rect x={x+8} y={y+8} width={w-16} height={h-16} rx="14" fill="#668d59" stroke="#d7d0a8" strokeWidth="4"/>
                    <path d={'M'+(x+24)+' '+(y+195)+'H'+(x+w-24)+' M'+(x+150)+' '+(y+24)+'V'+(y+h-24)} stroke="#d9c99c" strokeWidth="13" strokeLinecap="round" fill="none"/>
                    <path d={'M'+(x+24)+' '+(y+195)+'H'+(x+w-24)+' M'+(x+150)+' '+(y+24)+'V'+(y+h-24)} stroke="#f0e5c4" strokeWidth="2" strokeDasharray="7 9" fill="none"/>
                    {[[x+35,y+42],[x+265,y+42],[x+35,y+345],[x+265,y+345],[x+45,y+195],[x+255,y+195]].map(([tx,ty],i)=><MapTree key={'plaza-tree-'+i} x={tx} y={ty} variant={i%3} scale={0.88}/>)}
                    <rect x={x+18} y={y+18} width="264" height="354" rx="12" fill="none" stroke="#b6c98a" strokeWidth="2" strokeDasharray="5 8" opacity=".7"/>
                  </g>:<g fill="#93a983" stroke="#e0d3ac" strokeWidth="3">
                    <rect x={x+12} y={y+12} width="130" height="176" rx="8"/>
                    <rect x={x+158} y={y+12} width="130" height="176" rx="8"/>
                    <rect x={x+12} y={y+202} width="130" height="176" rx="8"/>
                    <rect x={x+158} y={y+202} width="130" height="176" rx="8"/>
                  </g>}
                  <g className={'nexora-row-buildings row-'+(r+1)}>
                    {(()=>{
                      const plans=cityBuildingPlan;
                      const labels={home:'HOME',shop:'SHOP',gunshop:'GUN SHOP',hospital:'HOSPITAL',bank:'BANK',court:'COURTHOUSE',largeHome:'LARGE RESIDENCE',police:'POLICE',townhall:'TOWN HALL',park:'PARK',club:'CLUB',casino:'CASINO',tower:'SKY TOWER',taxi:'TAXI',realtor:'REAL ESTATE',factory:'FACTORY',green:'GREEN SPACE'};
                      return <g key={'nexora-placed-block-'+(c+1)} className={'nexora-placed-block block-'+(c+1)}>
                        {plans[r][c].map((type,sector)=>({type,sector})).sort((a,b)=>(a.type==='townhall'?1:0)-(b.type==='townhall'?1:0)).map(({type,sector})=>{
                          const isTownHall=type==='townhall';
                          const px=isTownHall?x+75:x+12+(sector%2)*146;
                          const py=isTownHall?y+89:y+12+Math.floor(sector/2)*190;
                          if(type==='empty')return null;
                          return <g key={'lot-'+sector} className={'nexora-placed-lot lot-'+type} transform={'translate('+px+' '+py+')'+(isTownHall?' scale(1.25)':'')}>
                            <ellipse cx="65" cy="151" rx="54" ry="10" fill="#17231b" opacity=".32"/>
                            {(()=>{const seed=(r*13+c*7+sector*3)%4;const carColors=['#e5a13c','#3e9bc0','#c85a54','#8b70b8'];return <g className={'lot-amenities amenity-seed-'+seed}>
                              <g className="amenity-garden" transform={'translate('+(3+(seed*3)%10)+' 164)'}>
                                <ellipse cx="9" cy="22" rx="10" ry="3" fill="#263c28" opacity=".35"/>
                                <path d="M1 21L4 16H15L18 21Z" fill="#b68b61" stroke="#f1d5a5" strokeWidth="1.2"/>
                                <path d="M3 17L6 13H14L17 17Z" fill="#5b9c49"/>
                                <path d="M9 17V8" stroke="#795333" strokeWidth="2.2"/>
                                <MapTree x={9} y={7} variant={seed%3} scale={0.34}/>
                              </g>
                              <g className="amenity-parking" transform={'translate('+(26+(seed*5)%14)+' 170)'}>
                                <path d="M0 1L25 1L25 15L0 15Z" fill="#d8d1b9" opacity=".65" stroke="#fff1d2" strokeWidth="1" strokeDasharray="3 2"/>
                                <path d="M3 10L7 5H19L23 10V14H3Z" fill={carColors[seed]} stroke="#35434a" strokeWidth="1.1"/>
                                <path d="M8 5L11 2H17L20 5Z" fill="#b9e0e7" stroke="#43575d" strokeWidth=".8"/>
                                <path d="M11 3V6M17 3V6" stroke="#e9f4ed" strokeWidth=".7"/>
                                <circle cx="8" cy="14" r="2" fill="#263139"/><circle cx="19" cy="14" r="2" fill="#263139"/>
                                <path d="M5 10H21" stroke="#fff0cb" strokeWidth=".7" opacity=".8"/>
                              </g>
                              <g className="amenity-city-detail" transform={'translate('+(101-(seed*3)%9)+' 163)'}>
                                <ellipse cx="8" cy="25" rx="7" ry="2.5" fill="#263c28" opacity=".35"/>
                                <path d="M8 24V4" stroke="#4d5960" strokeWidth="2.2"/>
                                <path d="M8 5L14 2" stroke="#4d5960" strokeWidth="1.8"/>
                                <path d="M12 1Q17 -1 18 3L17 7H11Z" fill="#f3c86b" stroke="#fff0bc" strokeWidth="1"/>
                                <path className="amenity-lamp-glow" d="M11 7Q18 9 20 17Q14 14 9 17Z" fill="#ffe49a" opacity=".32"/>
                                <path d="M3 24H13" stroke="#b6a47e" strokeWidth="2"/>
                              </g>
                              <g className="amenity-leisure" transform={'translate('+(70+(seed*4)%12)+' 170)'}>
                                <ellipse cx="12" cy="15" rx="12" ry="3.5" fill="#263c28" opacity=".3"/>
                                <ellipse cx="12" cy="11" rx="10" ry="5.5" fill="#c6d6c5" stroke="#f6e8c8" strokeWidth="1.3"/>
                                <ellipse cx="12" cy="10" rx="7.5" ry="3.7" fill="#36a9cf" stroke="#e3f5ef" strokeWidth=".9"/>
                                <path className="amenity-water" d="M12 9Q9 4 12 1Q15 5 12 9Z" fill="#9cecff" stroke="#e5fbff" strokeWidth=".8"/>
                                <path d="M12 9L9 5M12 9L15 5" stroke="#d7f8ff" strokeWidth=".8"/>
                                <circle cx="12" cy="10" r="1.4" fill="#efffff"/>
                              </g>
                              <g className="amenity-bench" transform={'translate('+(45+(seed*7)%18)+' 179)'}>
                                <path d="M0 2H17V6H0Z" fill="#a96c3e" stroke="#f0c58a" strokeWidth=".8"/>
                                <path d="M2 6V10M15 6V10" stroke="#555b50" strokeWidth="1.2"/>
                                <path d="M1 1L1 -1H16V1" fill="none" stroke="#e2b27a" strokeWidth="1"/>
                              </g>
                            </g>})()}

                            {(type==='home'||type==='largeHome')&&<g className={'residential-3d residential-3d-v'+((r*7+c*3+sector)%4)} transform="translate(0 0)">
                              {(()=>{
                                const v=(r*7+c*3+sector)%4;
                                const floors=type==='largeHome'?6:4;
                                const p=[
                                  {front:'#f1eee7',side:'#9ca7a7',trim:'#ffffff',accent:'#c98755',glass:'#3986a0',roof:'#4b5861',shadow:'#27343b'},
                                  {front:'#e8e4d8',side:'#b9a47f',trim:'#fff1d8',accent:'#d7b477',glass:'#287f9e',roof:'#66727a',shadow:'#33424a'},
                                  {front:'#d9c0a1',side:'#a87955',trim:'#f5dfbd',accent:'#e39a50',glass:'#347f9b',roof:'#57545a',shadow:'#392f2c'},
                                  {front:'#eef0ed',side:'#7c8b91',trim:'#ffffff',accent:'#4d5964',glass:'#247c9f',roof:'#39434d',shadow:'#222d38'}
                                ][v];
                                const floorYs=Array.from({length:floors},(_,i)=>105-i*15);
                                return <g className="residential-architecture">
                                  <ellipse cx="65" cy="151" rx="60" ry="12" fill="#15231c" opacity=".32"/>
                                  <path d="M1 139L29 119L128 119L99 164L1 164Z" fill="#b9aa89" stroke="#f6ead3" strokeWidth="2.2"/>
                                  <path d="M5 139L29 122L124 122L97 158L5 158Z" fill="#6a9852" stroke="#d6e5ad" strokeWidth="1.5"/>
                                  <path d="M8 138L29 124L119 124L96 153L8 153Z" fill="#8bbd61" opacity=".75"/>
                                  <path d="M18 54L91 54L113 38L113 128L91 145L18 145Z" fill={p.side} stroke="#5d6665" strokeWidth="1.8"/>
                                  <path d="M18 54L91 54L91 145L18 145Z" fill={p.front} stroke="#737b78" strokeWidth="1.8"/>
                                  <path d="M91 54L113 38V128L91 145Z" fill={p.side} stroke="#5b6566" strokeWidth="1.8"/>
                                  <path d="M14 54L40 30L119 37L91 61Z" fill={p.roof} stroke="#d6cbb9" strokeWidth="2"/>
                                  <path d="M18 52L42 34L113 40L91 58Z" fill="#6d777b" stroke={p.trim} strokeWidth="1.5"/>
                                  <path d="M18 54L91 54L91 61L18 61Z" fill={p.trim}/>
                                  <path d="M91 54L113 38V45L91 61Z" fill="#e7e5dc"/>
                                  {floorYs.map((fy,i)=><g key={'res-floor-detail-'+i}>
                                    <path d={'M18 '+(fy+14)+'H91'} stroke={p.accent} strokeWidth="2.2"/>
                                    <path d={'M91 '+(fy+14)+'L113 '+(fy-2)} stroke="#f4e7d2" strokeWidth="1.5"/>
                                    {Array.from({length:3},(_,j)=><g key={'res-window-'+i+'-'+j}>
                                      <rect x={24+j*21} y={fy} width="14" height="11" rx="1.2" fill={p.glass} stroke={p.trim} strokeWidth="1.8"/>
                                      <path d={'M'+(31+j*21)+' '+fy+'v11'} stroke="#bce5e9" strokeWidth="1.2" opacity=".9"/>
                                      <path d={'M'+(24+j*21)+' '+(fy+10)+'h14'} stroke={p.shadow} strokeWidth="1"/>
                                      <path d={'M'+(94+j*5)+' '+(fy-1-j*3)+'l7 -5v10l-7 5z'} fill={p.glass} stroke={p.trim} strokeWidth="1"/>
                                    </g>)}
                                    <path d={'M20 '+(fy+13)+'H91'} stroke="#f7f0e5" strokeWidth="1.3"/>
                                    {v!==1&&<g>
                                      <path d={'M21 '+(fy+1)+'H43V'+(fy+5)+'H21Z'} fill="#d8e2df" stroke="#65777b" strokeWidth="1"/>
                                      <path d={'M21 '+(fy+5)+'V'+(fy+9)+'M43 '+(fy+5)+'V'+(fy+9)+'M21 '+(fy+9)+'H43'} stroke={p.trim} strokeWidth="1.4"/>
                                      <path d={'M25 '+(fy+3)+'h14'} stroke="#a9d8db" strokeWidth="1"/>
                                      <path d={'M23 '+(fy+1)+'q8 -5 18 0'} fill="none" stroke="#f4f4e9" strokeWidth="1.4"/>
                                      <path d={'M27 '+(fy+1)+'v-3h10v3'} fill="none" stroke="#5e7d62" strokeWidth="1"/>
                                    </g>}
                                  </g>)}
                                  {v===1&&<g>
                                    <path d="M17 58Q53 42 91 58V65Q53 49 17 65Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 73Q53 57 91 73V78Q53 62 18 78Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 88Q53 72 91 88V93Q53 77 18 93Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                    <path d="M18 103Q53 87 91 103V108Q53 92 18 108Z" fill="#d9e8e5" stroke="#7d9997" strokeWidth="1.5"/>
                                  </g>}
                                  {v!==1&&floorYs.slice(0,Math.min(floors,5)).map((fy,i)=><g key={'res-balcony-'+i}>
                                    <path d={'M20 '+(fy+12)+'H46V'+(fy+17)+'H20Z'} fill="#e7e5dc" stroke="#87918c" strokeWidth="1"/>
                                    <path d={'M20 '+(fy+12)+'v-5h26v5M25 '+(fy+7)+'v5M32 '+(fy+7)+'v5M39 '+(fy+7)+'v5'} fill="none" stroke="#f7f6ed" strokeWidth="1.3"/>
                                    <path d={'M23 '+(fy+6)+'q5 -7 10 0'} fill="none" stroke="#5b9650" strokeWidth="2.5"/>
                                    <circle cx="27" cy={fy+5} r="2.2" fill="#6db64d"/>
                                  </g>)}
                                  {v===0&&<g>
                                    <path d="M48 30V17H76V30" fill="#c9824e" stroke="#f0d7b5" strokeWidth="2"/>
                                    <path d="M44 18H80V23H44Z" fill="#f3e5d0"/>
                                    <path d="M50 18V13H74V18" fill="none" stroke="#9e6843" strokeWidth="2"/>
                                    <path d="M97 30l13 -9v7l-13 9Z" fill="#b5c3c0"/>
                                  </g>}
                                  {v===2&&<g>
                                    <path d="M17 51L42 25L119 33L91 58Z" fill="#e4b77d" stroke="#fff0d6" strokeWidth="2"/>
                                    <path d="M44 29L91 33L91 39L44 35Z" fill="#a96e42"/>
                                    <path d="M49 29V45M58 30V46M67 31V47" stroke="#f6dfbd" strokeWidth="2"/>
                                  </g>}
                                  {v===3&&<g>
                                    <path d="M29 36H76V48H29Z" fill="#3c4a56" stroke="#c7d0cf" strokeWidth="1.5"/>
                                    <path d="M34 36V23H72V36" fill="none" stroke="#e6c58e" strokeWidth="3"/>
                                    <path d="M35 23H71" stroke="#f7e3b8" strokeWidth="3"/>
                                    <path d="M96 35L109 26V38L96 47Z" fill="#43525b"/>
                                  </g>}
                                  <path d="M45 145V123Q45 116 53 116H67Q75 116 75 123V145Z" fill="#4a6672" stroke="#f3e4cb" strokeWidth="2"/>
                                  <path d="M52 121H68V145H52Z" fill="#8bc3cb" stroke="#dcebe3" strokeWidth="1.2"/>
                                  <path d="M60 121V145" stroke="#d8eeee" strokeWidth="1.2"/>
                                  <path d="M40 145H81" stroke="#f7ebd5" strokeWidth="3"/>
                                  <path d="M17 146L92 146L114 130" fill="none" stroke="#f4e8d2" strokeWidth="2.5"/>
                                  <path d="M18 149L91 149L107 137" fill="none" stroke="#8c9b8a" strokeWidth="1.5"/>
                                  {[[12,133],[108,132],[24,153],[96,154],[9,91],[115,87]].map(([tx,ty],i)=><g key={'res-landscape-'+i}>
                                    <ellipse cx={tx+2} cy={ty+5} rx="8" ry="3.5" fill="#28442c" opacity=".35"/>
                                    <circle cx={tx} cy={ty} r={i<2?8:5.5} fill={i%2?'#3e8b42':'#62a94d'} stroke="#b8d78a" strokeWidth="1.3"/>
                                    <circle cx={tx-2} cy={ty-2} r={i<2?3:2} fill="#8ecf5b"/>
                                  </g>)}
                                  <g transform="translate(7 143)">
                                    <path d="M0 0L9 -7H27L34 0V8H0Z" fill={v===2?'#d9a14d':'#3e8bb2'} stroke="#35474b" strokeWidth="1"/>
                                    <path d="M9 -7L14 -12H24L27 -7Z" fill="#b7dce5" stroke="#35474b" strokeWidth="1"/>
                                    <circle cx="8" cy="8" r="3" fill="#273137"/><circle cx="27" cy="8" r="3" fill="#273137"/>
                                  </g>
                                  <g transform="translate(83 151)">
                                    <rect x="0" y="-7" width="17" height="6" rx="2" fill="#e7d6b7" stroke="#8b806d" strokeWidth="1"/>
                                    <path d="M3 -8V-12M14 -8V-12" stroke="#765c43" strokeWidth="1.2"/>
                                  </g>
                                  <path d="M13 136L13 123M117 129L117 116" stroke="#6c5844" strokeWidth="2"/>
                                  <circle cx="13" cy="121" r="3.5" fill="#5c9b4a" stroke="#c1d99a" strokeWidth="1"/>
                                  <circle cx="117" cy="114" r="3.5" fill="#5c9b4a" stroke="#c1d99a" strokeWidth="1"/>
                                </g>;
                              })()}
                            </g>}{type==='shop'&&<g className="city-store-3d">
                              <path d="M3 141L29 121H119L94 158H3Z" fill="#9b8c76" stroke="#e5d7c0" strokeWidth="2"/>
                              <path d="M8 135L31 120H116L94 143H8Z" fill="#6d9858"/>
                              <path d="M15 76H92V137H15Z" fill="#d9b995" stroke="#776657" strokeWidth="2"/>
                              <path d="M92 76L115 59V121L92 137Z" fill="#a77c62" stroke="#776657" strokeWidth="2"/>
                              <path d="M8 76L34 49H115L92 76Z" fill="#f0dfc8" stroke="#877565" strokeWidth="2"/>
                              <path d="M15 87H92V94H15Z" fill="#287e9d"/>
                              <path d="M15 115H92V122H15Z" fill="#bd7144"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#246b8d"/>
                              <path d="M92 115L115 98V106L92 122Z" fill="#a85f3a"/>
                              {Array.from({length:3},(_,i)=><g key={'store-upper-window-'+i}>
                                <rect x={22+i*22} y="98" width="15" height="14" fill="#73b9ca" stroke="#f4e6d3" strokeWidth="2"/>
                                <path d={'M'+(29+i*22)+' 98V112'} stroke="#d9eeee" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M98 97L111 87V112L98 122Z" fill="#70b6c8" stroke="#f1e4d1" strokeWidth="1.5"/>
                              <path d="M19 76L34 57H96V76Z" fill="#e9d4b8" stroke="#9c8265" strokeWidth="2"/>
                              <path d="M17 82H91L100 91V105H17Z" fill="#e9a43e" stroke="#986c3b" strokeWidth="2"/>
                              {Array.from({length:6},(_,i)=><path key={'store-awning-stripe-'+i} d={'M'+(19+i*13)+' 83V104'} stroke={i%2?'#fff0d7':'#d94c37'} strokeWidth="7"/> )}
                              <path d="M17 104H100" stroke="#f5e5c9" strokeWidth="3"/>
                              <rect x="24" y="107" width="24" height="30" fill="#4d9eae" stroke="#f0e2ca" strokeWidth="2"/>
                              <rect x="53" y="107" width="33" height="30" fill="#66b6c5" stroke="#f0e2ca" strokeWidth="2"/>
                              <path d="M36 107V137M69 107V137" stroke="#d9eeee" strokeWidth="1.5"/>
                              <path d="M53 107H86" stroke="#d9eeee" strokeWidth="1.5"/>
                              <rect x="34" y="58" width="46" height="13" rx="2" fill="#276f98" stroke="#e9c16b" strokeWidth="1.5"/>
                              <text x="57" y="67" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#fff4d7">STORE</text>
                              <path d="M99 100L111 91V119L99 128Z" fill="#347d9b" stroke="#e8ddca" strokeWidth="1.5"/>
                              <rect x="102" y="106" width="7" height="15" fill="#d9b87b"/>
                              <path d="M27 21L44 11H102L86 21Z" fill="#3c4650" stroke="#e8d9c2" strokeWidth="2"/>
                              <path d="M29 20V43M88 20V43" stroke="#46525b" strokeWidth="2"/>
                              <path d="M38 20L51 13L64 20L51 27Z" fill="#2b78b7" stroke="#d8e6e5" strokeWidth="1.5"/>
                              <path d="M42 19L51 15L60 19L51 24Z" fill="#8fc8e1"/>
                              <rect x="68" y="12" width="17" height="9" rx="2" fill="#737e83" stroke="#e4d9c8" strokeWidth="1.5"/>
                              <circle cx="76.5" cy="16.5" r="3" fill="#3c474c"/>
                              <path d="M8 143H98" stroke="#f2e7d2" strokeWidth="3"/>
                              {[[12,125],[108,126],[20,145],[101,145],[8,94],[113,91]].map(([tx,ty],i)=><g key={'store-landscape-'+i}>
                                <circle cx={tx} cy={ty+4} r={i<2?8:6} fill="#355b38" opacity=".35"/>
                                <circle cx={tx} cy={ty} r={i<2?8:6} fill={i%2?'#4d8847':'#659b50'} stroke="#b1ce88" strokeWidth="1.3"/>
                              </g>)}
                              <g transform="translate(9 145) scale(.34)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#278ac2" stroke="#4c5a5d" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#4c5a5d" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(77 145) scale(.34)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e5a044" stroke="#4c5a5d" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#4c5a5d" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                            </g>}{type==='gunshop'&&<g className="gun-shop-3d-reference">
                              <path d="M3 143L28 119L119 119L96 160L3 160Z" fill="#9aa78b" stroke="#e5d7bd" strokeWidth="2"/>
                              <path d="M8 139L29 119L116 119L94 151L8 151Z" fill="#668b50"/>
                              <path d="M14 137L33 119L112 119L93 143L14 143Z" fill="#414b54" stroke="#d8cbb2" strokeWidth="2"/>
                              <path d="M21 76H91V139H21Z" fill="#d8d2c5" stroke="#746f69" strokeWidth="2"/>
                              <path d="M91 76L113 61V124L91 139Z" fill="#858b91" stroke="#555f68" strokeWidth="2"/>
                              <path d="M14 76L38 51H113L91 76Z" fill="#e9e2d4" stroke="#707981" strokeWidth="2"/>
                              <path d="M21 82H91V89H21Z" fill="#c93437"/>
                              <path d="M91 82L113 67V74L91 89Z" fill="#a92631"/>
                              <path d="M21 103H91V108H21Z" fill="#c93437"/>
                              <path d="M91 103L113 88V94L91 108Z" fill="#a92631"/>
                              {Array.from({length:5},(_,i)=><g key={'gun-shop-window-'+i}>
                                <rect x={27+i*13} y="91" width="10" height="10" rx="1" fill="#438ba5" stroke="#e5e5dc" strokeWidth="1.5"/>
                                <path d={'M'+(32+i*13)+' 91V101'} stroke="#bce3e8" strokeWidth="1"/>
                              </g>)}
                              <path d="M95 91L107 82V101L95 110Z" fill="#4a8ba0" stroke="#dce4dc" strokeWidth="1.5"/>
                              <path d="M34 111H78V139H34Z" fill="#28536a" stroke="#e8dfca" strokeWidth="2"/>
                              <path d="M56 111V139M34 125H78" stroke="#8dc4d0" strokeWidth="1.5"/>
                              <path d="M17 76L38 51H113V58H38L17 83Z" fill="#d8cdb8" stroke="#7d7770" strokeWidth="1.5"/>
                              <path d="M27 67L45 49H103L91 67Z" fill="#333e4b" stroke="#b8c2c7" strokeWidth="2"/>
                              <path d="M34 64L49 53H99L87 64Z" fill="#253544"/>
                              <path d="M43 61L51 54H86L92 59L85 63H57L52 67L45 66Z" fill="#dce5e7" stroke="#83929a" strokeWidth="1.2"/>
                              <path d="M58 56L66 56L69 60L64 63L58 61Z" fill="#a9b8bd"/>
                              <circle cx="92" cy="58" r="6" fill="none" stroke="#dc4a3e" strokeWidth="2"/>
                              <path d="M92 49V54M92 62V67M83 58H88M96 58H101" stroke="#dc4a3e" strokeWidth="1.5"/>
                              <rect x="42" y="37" width="57" height="17" rx="2" fill="#263544" stroke="#bfc7c8" strokeWidth="2"/>
                              <path d="M45 40H96V51H45Z" fill="#354a5b"/>
                              <text x="70" y="49" textAnchor="middle" fontSize="8" fontWeight="900" fill="#fff3df">GUN SHOP</text>
                              <path d="M29 79H96V85H29Z" fill="#f0e5d0"/>
                              <path d="M31 85H94V92H31Z" fill="#c83437"/>
                              {Array.from({length:6},(_,i)=><path key={'gun-awning-stripe-'+i} d={'M'+(32+i*10)+' 85v7'} stroke="#fff0d8" strokeWidth="4"/> )}
                              <path d="M3 115L24 96L48 96L27 115Z" fill="#7e8a91" stroke="#d2d7d4" strokeWidth="2"/>
                              <path d="M7 113L27 98L45 98L25 113Z" fill="#53616a"/>
                              <path d="M5 116L5 143M47 100V129M5 143L47 129" fill="none" stroke="#303e49" strokeWidth="2"/>
                              {[[12,121],[21,114],[34,112],[41,119]].map(([x,y],i)=><g key={'gun-yard-crate-'+i}>
                                <rect x={x} y={y} width="8" height="7" rx="1" fill={i%2?'#687c58':'#8c9566'} stroke="#35463b" strokeWidth="1"/>
                                <path d={'M'+x+' '+(y+3)+'h8'} stroke="#c5c39a" strokeWidth="1"/>
                              </g>)}
                              <rect x="97" y="124" width="12" height="9" rx="1" fill="#5c6b70" stroke="#c4c7bc" strokeWidth="1"/>
                              <path d="M99 124V133M105 124V133" stroke="#d5d4c7" strokeWidth="1"/>
                              {[[12,148],[109,143],[16,91],[115,99]].map(([x,y],i)=><g key={'gun-shop-shrub-'+i}>
                                <ellipse cx={x} cy={y+4} rx="7" ry="3" fill="#263d2c" opacity=".35"/>
                                <circle cx={x} cy={y} r="5" fill={i%2?'#4c8c42':'#65a34d'} stroke="#b6ce8b" strokeWidth="1"/>
                              </g>)}
                              <path d="M2 153H95" stroke="#eee3cc" strokeWidth="3"/>
                              <path d="M8 158L24 146L30 149L15 161Z" fill="#d9c7a4"/>
                              <path d="M80 145L96 134L102 137L87 150Z" fill="#d9c7a4"/>
                            </g>}
                            {type==='hospital'&&<g className="hospital-3d-reference">
                              <path d="M3 139L29 119H119L94 158H3Z" fill="#9caa88" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 132L31 119H116L94 139Z" fill="#6f985d"/>
                              <path d="M15 130L33 119L112 119L94 132Z" fill="#d8d5c9"/>
                              <path d="M20 78H91V139H20Z" fill="#e9eeee" stroke="#8a9b9e" strokeWidth="2"/>
                              <path d="M91 78L113 62V124L91 139Z" fill="#b9c9c9" stroke="#7f9699" strokeWidth="2"/>
                              <path d="M13 78L37 53H113L91 78Z" fill="#f3f4ef" stroke="#87999b" strokeWidth="2"/>
                              <path d="M20 89H91V98H20Z" fill="#53b9b8"/>
                              <path d="M20 117H91V125H20Z" fill="#55b9b7"/>
                              <path d="M91 89L113 73V82L91 98Z" fill="#3c9f9e"/>
                              <path d="M91 117L113 101V109L91 125Z" fill="#3c9f9e"/>
                              {Array.from({length:3},(_,i)=><g key={'hospital-front-window-'+i}>
                                <rect x={27+i*21} y="101" width="14" height="13" rx="1" fill="#76b9c8" stroke="#f4f4ed" strokeWidth="2"/>
                                <path d={'M'+(34+i*21)+' 101V114'} stroke="#d7e9e7" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M96 94L108 85V113L96 122Z" fill="#6faebb" stroke="#e5eeea" strokeWidth="1.5"/>
                              <path d="M35 126H77V139H35Z" fill="#5c7880" stroke="#f0f0e9" strokeWidth="2"/>
                              <path d="M56 126V139" stroke="#d6e5df" strokeWidth="2"/>
                              <path d="M35 53L55 34H96L113 53Z" fill="#dce4e1" stroke="#87999b" strokeWidth="2"/>
                              <path d="M35 53H113V60H35Z" fill="#c73d3b"/>
                              <path d="M35 60H113V65H35Z" fill="#f5f2e9"/>
                              <rect x="52" y="38" width="20" height="27" rx="2" fill="#f7f5ee" stroke="#c8d0cb" strokeWidth="1.5"/>
                              <path d="M60 42H65V49H72V54H65V61H60V54H53V49H60Z" fill="#d83f3c"/>
                              <rect x="43" y="67" width="58" height="8" rx="2" fill="#f8f2e8" stroke="#b6c3be" strokeWidth="1"/>
                              <text x="72" y="73" textAnchor="middle" fontSize="5.5" fontWeight="bold" fill="#bd3937">MEDICAL CENTER</text>
                              <path d="M28 34L47 18H93L111 34Z" fill="#7b8587" stroke="#4d5b5e" strokeWidth="2"/>
                              <path d="M33 31L49 20H90L105 31Z" fill="#374c4d"/>
                              <path d="M39 30H98" stroke="#c7d0ca" strokeWidth="2"/>
                              <path d="M44 17L52 11H89L98 17" fill="none" stroke="#677477" strokeWidth="2"/>
                              <path d="M23 29L44 14H91L108 27" fill="none" stroke="#aab4ae" strokeWidth="2"/>
                              <path d="M42 25L54 16H83L95 25Z" fill="#426d65" stroke="#dfe7df" strokeWidth="1.5"/>
                              <circle cx="69" cy="21" r="8" fill="#f4f3e9" stroke="#d1d7cd" strokeWidth="1.5"/>
                              <path d="M66 16H72V19H75V23H72V26H66V23H63V19H66Z" fill="#d8403c"/>
                              <path d="M18 139H99" stroke="#e8e1ca" strokeWidth="3"/>
                              <path d="M10 119L18 112L24 118L18 126Z" fill="#4d8050"/>
                              <circle cx="17" cy="112" r="8" fill="#4e854a" stroke="#a8c77d" strokeWidth="1.5"/>
                              <path d="M102 129L111 121L118 127L111 135Z" fill="#4d8050"/>
                              <circle cx="110" cy="120" r="8" fill="#578c4e" stroke="#a8c77d" strokeWidth="1.5"/>
                              <g transform="translate(82 137) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#f5f4ed" stroke="#718186" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#dce8e7" stroke="#718186" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -18H41V-14H45V-10H41V-6H36V-10H32V-14H36Z" fill="#d93e3a"/>
                                <circle cx="18" cy="17" r="7" fill="#354248"/><circle cx="65" cy="17" r="7" fill="#354248"/>
                              </g>
                            </g>}
                            {type==='police'&&<g className="police-building-3d">
                              <path d="M3 139L28 119H119L94 158H3Z" fill="#a8ad9b" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 132L31 119H115L94 141H9Z" fill="#6e925c"/>
                              <path d="M14 128L31 117H111L94 132Z" fill="#d6d6ca"/>
                              <path d="M17 76H92V137H17Z" fill="#d9dedb" stroke="#77858a" strokeWidth="2"/>
                              <path d="M92 76L115 59V121L92 137Z" fill="#9eaaa9" stroke="#6d7d82" strokeWidth="2"/>
                              <path d="M10 76L35 51H115L92 76Z" fill="#e6e8e1" stroke="#7b8889" strokeWidth="2"/>
                              <path d="M17 87H92V94H17Z" fill="#326ca5"/>
                              <path d="M17 117H92V124H17Z" fill="#326ca5"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#285a91"/>
                              <path d="M92 117L115 100V108L92 124Z" fill="#285a91"/>
                              {Array.from({length:3},(_,i)=><g key={'police-wing-window-'+i}>
                                <rect x={23+i*22} y="99" width="15" height="14" rx="1" fill="#6ca6bd" stroke="#f0eee5" strokeWidth="2"/>
                                <path d={'M'+(30+i*22)+' 99V113'} stroke="#d9e9e7" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M97 96L110 86V113L97 123Z" fill="#6da6b9" stroke="#e5eee7" strokeWidth="1.5"/>
                              <path d="M17 76L43 48H84L92 76Z" fill="#f0f0e9" stroke="#7d898a" strokeWidth="2"/>
                              <path d="M43 48H84V136H43Z" fill="#e6e8e3" stroke="#75858a" strokeWidth="2"/>
                              <path d="M43 48H84V59H43Z" fill="#2f67a1"/>
                              <rect x="47" y="69" width="33" height="24" rx="2" fill="#245b96" stroke="#e8e8df" strokeWidth="2"/>
                              <path d="M61 73L64 78L70 79L66 84L67 90L61 87L56 90L57 84L53 79L59 78Z" fill="#f0cf69" stroke="#c49d42" strokeWidth="1"/>
                              <text x="63.5" y="101" textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#244f7b">POLICE</text>
                              <rect x="49" y="108" width="29" height="29" fill="#315c7b" stroke="#e4e9e1" strokeWidth="2"/>
                              <path d="M63.5 108V137" stroke="#d4e4e3" strokeWidth="1.5"/>
                              <path d="M34 51V32L65 32" fill="none" stroke="#7b8583" strokeWidth="3"/>
                              <path d="M34 32V9" stroke="#6e7775" strokeWidth="2.5"/>
                              <path d="M35 12L55 17L35 24Z" fill="#2865a3" stroke="#d9d6c6" strokeWidth="1"/>
                              <path d="M104 58L104 25L111 18L118 25L118 56" fill="#7e8581" stroke="#4d5657" strokeWidth="2"/>
                              <path d="M111 18V5M105 15H117M107 10H115" stroke="#a9b0a9" strokeWidth="2"/>
                              <circle cx="111" cy="5" r="2" fill="#e5e3d6"/>
                              <path d="M29 139H95" stroke="#f1e8d2" strokeWidth="3"/>
                              <path d="M8 121L17 113L25 119L17 127Z" fill="#477a48"/>
                              <circle cx="16" cy="113" r="8" fill="#4d8548" stroke="#a8c77d" strokeWidth="1.5"/>
                              <path d="M101 132L111 124L119 130L111 138Z" fill="#477a48"/>
                              <circle cx="111" cy="124" r="8" fill="#568b4e" stroke="#a8c77d" strokeWidth="1.5"/>
                              <g transform="translate(7 143) scale(.38)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e9ece8" stroke="#59666a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b9d1d6" stroke="#59666a" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -18H41V-14H45V-10H41V-6H36V-10H32V-14H36Z" fill="#d93e3a"/>
                                <path d="M36 -24H45" stroke="#d33d3b" strokeWidth="4"/>
                                <circle cx="18" cy="17" r="7" fill="#354248"/><circle cx="65" cy="17" r="7" fill="#354248"/>
                              </g>
                              <g transform="translate(80 143) scale(.38)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#26394a" stroke="#59666a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8c8d4" stroke="#59666a" strokeWidth="2"/>
                                <rect x="31" y="-20" width="18" height="8" fill="#7db5c2"/>
                                <path d="M36 -24H45" stroke="#e9eeee" strokeWidth="4"/>
                                <circle cx="18" cy="17" r="7" fill="#222b30"/><circle cx="65" cy="17" r="7" fill="#222b30"/>
                              </g>
                            </g>}
                            {type==='bank'&&<g className="city-bank-3d">
                              <path d="M2 143L29 121H119L94 160H2Z" fill="#a8b47b" stroke="#e6d9bd" strokeWidth="2"/>
                              <path d="M8 135L31 119H114L92 145H8Z" fill="#d9d0b9"/>
                              <path d="M17 77H93V139H17Z" fill="#d7c6a9" stroke="#766b68" strokeWidth="2"/>
                              <path d="M93 77L116 60V123L93 139Z" fill="#9d8b83" stroke="#665f65" strokeWidth="2"/>
                              <path d="M8 77L35 49H116L93 77Z" fill="#f2e3c9" stroke="#86796e" strokeWidth="2"/>
                              <path d="M12 72L35 47H117L95 73Z" fill="#293d59" stroke="#d6b36a" strokeWidth="4"/>
                              <path d="M15 78H95V86H15Z" fill="#e3ae3f"/>
                              <path d="M95 78L117 62V70L95 86Z" fill="#c58b32"/>
                              <path d="M17 89H93V96H17Z" fill="#294968"/>
                              <path d="M17 96H93V119H17Z" fill="#4d9db5" stroke="#f1e4ce" strokeWidth="2"/>
                              {Array.from({length:3},(_,i)=><g key={'bank-window-'+i}>
                                <path d={'M'+(23+i*22)+' 97V118'} stroke="#d7eef0" strokeWidth="2"/>
                                <path d={'M'+(25+i*22)+' 99L'+(38+i*22)+' 99'} stroke="#a9d8e0" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M93 96L116 80V103L93 119Z" fill="#315b78" stroke="#e6d8bf" strokeWidth="2"/>
                              <path d="M24 79L35 63H95V79Z" fill="#d9c6a6"/>
                              <path d="M17 82H96V93H17Z" fill="#d79b32" stroke="#775c36" strokeWidth="2"/>
                              <rect x="21" y="83" width="70" height="19" rx="2" fill="#263e5c" stroke="#e9b64c" strokeWidth="3"/>
                              <text x="56" y="97" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#ffd66b">BANK</text>
                              <path d="M27 104H36V137H27Z" fill="#e8d4b0" stroke="#9e8665" strokeWidth="1.5"/>
                              <path d="M77 104H86V137H77Z" fill="#e8d4b0" stroke="#9e8665" strokeWidth="1.5"/>
                              <path d="M24 103H39M74 103H89" stroke="#f5d99e" strokeWidth="4"/>
                              <rect x="45" y="113" width="23" height="26" rx="10" fill="#5bb2c4" stroke="#f4e5ce" strokeWidth="3"/>
                              <path d="M56.5 114V138" stroke="#d5f0ec" strokeWidth="1.5"/>
                              <path d="M41 139L71 139L78 148H34Z" fill="#d8c6a9" stroke="#8e7c68" strokeWidth="2"/>
                              <path d="M30 147H82" stroke="#f4e4c9" strokeWidth="3"/>
                              <path d="M101 104L114 95V124L101 133Z" fill="#303e55" stroke="#d2b16a" strokeWidth="2"/>
                              <circle cx="107.5" cy="113" r="8" fill="#182b42" stroke="#d4b36d" strokeWidth="2"/>
                              <circle cx="107.5" cy="113" r="4" fill="none" stroke="#d4b36d" strokeWidth="1.5"/>
                              <path d="M105 113H110M107.5 110V116" stroke="#d4b36d" strokeWidth="1.2"/>
                              <circle cx="56" cy="43" r="17" fill="#d99a25" stroke="#ffe18a" strokeWidth="3"/>
                              <circle cx="56" cy="43" r="12" fill="#f3bd42" stroke="#9b6821" strokeWidth="1.5"/>
                              <text x="56" y="51" textAnchor="middle" fontSize="22" fontWeight="bold" fill="#80521b">$</text>
                              <path d="M39 42L39 26M73 42V25" stroke="#d8b36b" strokeWidth="3"/>
                              <path d="M39 26L28 21L39 16Z" fill="#315c91" stroke="#d9c38b" strokeWidth="1"/>
                              <path d="M73 25L84 20L73 15Z" fill="#315c91" stroke="#d9c38b" strokeWidth="1"/>
                              <path d="M25 21L37 26" stroke="#f2f0e5" strokeWidth="1.5"/>
                              <rect x="18" y="121" width="12" height="19" rx="2" fill="#2778a0" stroke="#e4d5bb" strokeWidth="1.5"/>
                              <rect x="20" y="124" width="8" height="6" fill="#9fd1d7"/>
                              <path d="M21 133H27M21 136H27" stroke="#e5c76d" strokeWidth="1.5"/>
                              <rect x="92" y="125" width="12" height="17" rx="2" fill="#2778a0" stroke="#e4d5bb" strokeWidth="1.5"/>
                              <rect x="94" y="128" width="8" height="5" fill="#9fd1d7"/>
                              {[[10,130],[111,132],[15,151],[103,151],[5,91],[119,91]].map(([tx,ty],i)=><g key={'bank-landscape-'+i}>
                                <circle cx={tx} cy={ty+4} r={i<2?8:6} fill="#345a37" opacity=".35"/>
                                <circle cx={tx} cy={ty} r={i<2?9:6} fill={i%2?'#4b8245':'#65964d'} stroke="#b3cb83" strokeWidth="1.3"/>
                              </g>)}
                            </g>}
                            {type==='court'&&<g className="courthouse-classical-3d">
                              <path d="M2 142L28 119H111L128 143L98 165H20Z" fill="#b9b1a0" stroke="#e8ddc8" strokeWidth="2"/>
                              <path d="M9 140L31 123H108L120 141L96 158H25Z" fill="#d8cbb1" stroke="#9e927e" strokeWidth="1.5"/>
                              <path d="M19 127L38 110H99L116 128L96 145H34Z" fill="#eee2c9" stroke="#b8a88d" strokeWidth="2"/>
                              <path d="M29 79L91 79L108 65V121L91 137H29Z" fill="#d8c5a6" stroke="#8e806e" strokeWidth="2"/>
                              <path d="M91 79L108 65V119L91 137Z" fill="#b39f83" stroke="#8e806e" strokeWidth="1.5"/>
                              <path d="M19 81L59 53L101 81Z" fill="#e9d8b8" stroke="#9f8d72" strokeWidth="2"/>
                              <path d="M24 78L59 56L96 78" fill="none" stroke="#fff0d4" strokeWidth="3"/>
                              <path d="M28 80H91V88H28Z" fill="#b9a17f" stroke="#8f7a60" strokeWidth="1.5"/>
                              <path d="M36 83H84L94 91H26Z" fill="#e7d5b3" stroke="#a18d6f" strokeWidth="1.5"/>
                              <path d="M35 86L87 86L87 95L35 95Z" fill="#b99f7b"/>
                              <path d="M29 94H92V132H29Z" fill="#ddc9a8" stroke="#a38f70" strokeWidth="1.5"/>
                              {Array.from({length:5},(_,i)=><g key={'court-window-'+i}>
                                <path d={'M'+(33+i*12)+' 99h7v17h-7z'} fill="#315b83" stroke="#f0dfc1" strokeWidth="1.4"/>
                                <path d={'M'+(36.5+i*12)+' 99v17'} stroke="#a8d7e8" strokeWidth="1"/>
                                <path d={'M'+(32+i*12)+' 98h9'} stroke="#f7e9d0" strokeWidth="2"/>
                              </g>)}
                              <path d="M22 79H98" stroke="#f8e9ca" strokeWidth="5"/>
                              <path d="M27 89H96" stroke="#9f8a6c" strokeWidth="2"/>
                              <path d="M24 94L100 94" stroke="#f6e8cd" strokeWidth="3"/>
                              <path d="M32 91H39V133H32ZM47 91H54V133H47ZM63 91H70V133H63ZM78 91H85V133H78Z" fill="#f3e5c9" stroke="#9e8a6d" strokeWidth="1.5"/>
                              {Array.from({length:4},(_,i)=><path key={'court-column-cap-'+i} d={'M'+(30+i*15)+' 91h11l-2 4h-7z'} fill="#fff0d4" stroke="#9e8a6d" strokeWidth="1"/>)}
                              <path d="M54 109H65V137H54Z" fill="#5a4538" stroke="#e5d2b1" strokeWidth="2"/>
                              <path d="M56 112H63V135H56Z" fill="#806047"/>
                              <circle cx="61" cy="123" r="1" fill="#eacb78"/>
                              <path d="M26 133H91V139H26ZM22 139H96V145H22ZM17 145H101V151H17Z" fill="#e8d9bd" stroke="#a9977d" strokeWidth="1.2"/>
                              <path d="M36 71H83V77H36Z" fill="#24436b" stroke="#d7bd85" strokeWidth="1.5"/>
                              <path d="M53 72L59 66L66 72L59 78Z" fill="none" stroke="#f2d36e" strokeWidth="2"/>
                              <path d="M59 66V61M55 64H63" stroke="#f2d36e" strokeWidth="1.5"/>
                              <path d="M43 52Q43 30 60 27Q77 30 77 52Z" fill="#244b80" stroke="#d6b982" strokeWidth="3"/>
                              <path d="M48 50Q48 33 60 31Q72 33 72 50" fill="none" stroke="#7ea5d0" strokeWidth="2"/>
                              <path d="M60 28V13" stroke="#d8c18d" strokeWidth="3"/>
                              <path d="M60 13L74 17L60 22Z" fill="#315c91" stroke="#e5d1a2" strokeWidth="1"/>
                              <path d="M42 54H78" stroke="#f0dfbd" strokeWidth="4"/>
                              <path d="M45 55L40 61H80L75 55Z" fill="#c6ad83" stroke="#8f7c60" strokeWidth="1.5"/>
                              <path d="M12 128L12 105M111 126L111 102" stroke="#76543c" strokeWidth="3"/>
                              {[[12,104],[111,101]].map(([x,y],i)=><g key={'court-tree-'+i}>
                                <MapTree x={x} y={y-5} variant={i%3} scale={0.78}/>
                              </g>)}
                              {[[19,151],[107,149],[29,157],[97,157]].map(([x,y],i)=><g key={'court-shrub-'+i}>
                                <ellipse cx={x} cy={y} rx="6" ry="3.5" fill="#377b40"/>
                                <circle cx={x-2} cy={y-2} r="3" fill="#6bad52"/>
                                <circle cx={x+3} cy={y-2} r="3" fill="#4b9745"/>
                              </g>)}
                              <path d="M7 120V110M115 119V109" stroke="#4d4d52" strokeWidth="2"/>
                              <circle cx="7" cy="108" r="3" fill="#ffe5a0" stroke="#ad8a4d" strokeWidth="1"/>
                              <circle cx="115" cy="107" r="3" fill="#ffe5a0" stroke="#ad8a4d" strokeWidth="1"/>
                              <path d="M7 156L20 148M101 157L116 147" stroke="#f4e7cd" strokeWidth="2"/>
                            </g>}
                            {type==='townhall'&&<g>
                              <path d="M4 132L28 112H114L91 151H4Z" fill="#c5b58c"/>
                              <path d="M23 77H92V139H23Z" fill="#e4d9bd" stroke="#8d8068" strokeWidth="2"/>
                              <path d="M92 77L111 63V125L92 139Z" fill="#a9987d"/>
                              <path d="M14 78L58 50L102 78Z" fill="#c8b58f" stroke="#87765e" strokeWidth="2"/>
                              <path d="M43 53Q58 22 73 53Z" fill="#b8c9c1" stroke="#7b8d83" strokeWidth="2"/>
                              <path d="M58 22V12" stroke="#e8d9b4" strokeWidth="3"/>
                              {Array.from({length:4},(_,i)=><g key={'column-'+i}><rect x={31+i*16} y="86" width="6" height="49" fill="#f4ead3"/><path d={'M'+(28+i*16)+' 86h12'} stroke="#a99a7d" strokeWidth="4"/></g>)}
                              <rect x="52" y="116" width="15" height="23" fill="#7d6548"/>
                            </g>}
                            {(type==='park'||type==='green')&&<g className="full-green-park-3d">
                              {/* Raised park plinth: visible side faces create a stronger isometric footprint. */}
                              <path d="M1 7L64 1L129 7V179L64 185L1 179Z" fill="#294d31" stroke="#1b3827" strokeWidth="2"/>
                              <path d="M1 169L64 175L129 169V179L64 185L1 179Z" fill="#315d37"/>
                              <path d="M129 7V169L121 174V12Z" fill="#397341" opacity=".9"/>
                              <rect x="1" y="1" width="128" height="174" rx="7" fill="#4f9b42" stroke="#d7e5a5" strokeWidth="3"/>
                              <path d="M5 88L64 42L125 88L64 166Z" fill="#75b957" opacity=".8"/>
                              <path d="M8 88L64 43L121 88L64 163Z" fill="none" stroke="#e4d4b0" strokeWidth="12" strokeLinejoin="round"/>
                              <path d="M8 88L64 43L121 88L64 163Z" fill="none" stroke="#f8edcf" strokeWidth="2" strokeLinejoin="round"/>
                              {/* Fine stone joints and planted lawn islands. */}
                              <path d="M64 45L64 161M10 88L64 129L119 88M36 65L64 86L92 65" fill="none" stroke="#c9b895" strokeWidth="1" strokeDasharray="2 5" opacity=".7"/>
                              <path d="M5 87L18 77L31 87L18 97Z M98 110L111 101L123 110L111 119Z" fill="#4a963d" stroke="#a8cb78" strokeWidth="1"/>
                              <path d="M5 87L18 77L31 87L18 97Z M98 110L111 101L123 110L111 119Z" fill="none" stroke="#d4e4a0" strokeWidth="1" strokeDasharray="2 2"/>

                              <path d="M64 42L64 12M8 88L36 109M121 88L92 109M64 163L64 133" stroke="#e4d4b0" strokeWidth="8" strokeLinecap="round"/>
                              <path d="M64 42L64 12M8 88L36 109M121 88L92 109M64 163L64 133" stroke="#f8edcf" strokeWidth="1.5" strokeDasharray="4 5"/>
                              <ellipse cx="64" cy="88" rx="23" ry="17" fill="#c9b999" stroke="#8f8067" strokeWidth="2"/>
                              <ellipse cx="64" cy="86" rx="16" ry="11" fill="#168fc0" stroke="#f4e8d0" strokeWidth="3"/>
                              <ellipse cx="64" cy="86" rx="10" ry="6" fill="#42c4dd" stroke="#b5eced" strokeWidth="1.5"/>
                              <path d="M64 83Q58 72 64 68Q70 73 64 83M64 82Q73 74 76 78Q73 85 64 82" fill="#f3fbf7" stroke="#b7e9e9" strokeWidth="1"/>
                              <path d="M64 83V71" stroke="#f6ffff" strokeWidth="2"/>
                              <path d="M64 68L61 75L67 75Z" fill="#e8ffff"/>
                              <path d="M13 44L28 32L43 44L28 56Z" fill="#9b7049" stroke="#654b35" strokeWidth="2"/>
                              <path d="M17 43L28 34L39 43V58H17Z" fill="#bd8952" stroke="#654b35" strokeWidth="1.5"/>
                              <path d="M15 43L28 29L41 43" fill="#754b2d" stroke="#e2bb79" strokeWidth="2.5"/>
                              <path d="M21 47V57M35 47V57" stroke="#f1d49b" strokeWidth="2"/>
                              <path d="M89 28L111 28L120 42L98 42Z" fill="#d7a24a" stroke="#8a6138" strokeWidth="2"/>
                              <path d="M94 26L115 26L123 39L102 39Z" fill="#e5bb62" stroke="#8a6138" strokeWidth="1.5"/>
                              <path d="M98 39V58M108 39V58M119 39V58" stroke="#4776a0" strokeWidth="2.5"/>
                              <path d="M96 48L119 48M98 54L120 54" stroke="#d84f3f" strokeWidth="2.5"/>
                              <path d="M94 25L104 16L115 25Z" fill="#e74d3e" stroke="#a73a34" strokeWidth="1.5"/>
                              <path d="M87 61L101 53L115 61L101 69Z" fill="#d5b27b" stroke="#9b7c51" strokeWidth="1.5"/>
                              <path d="M11 126L24 118L37 126L24 134Z" fill="#a5c66c" stroke="#58804a" strokeWidth="1.5"/>
                              <path d="M88 128L103 119L117 127L102 136Z" fill="#a5c66c" stroke="#58804a" strokeWidth="1.5"/>
                              {[[14,21],[43,16],[91,18],[116,19],[15,153],[110,153],[28,69],[100,99],[34,137],[92,146],[49,29],[78,151]].map(([tx,ty],i)=><g key={'park-tree-3d-'+i}>
                                <MapTree x={tx} y={ty-3} variant={i%3} scale={0.62}/>
                              </g>)}
                              {[[43,75],[83,75],[44,111],[84,112],[21,95],[108,94]].map(([bx,by],i)=><g key={'park-flowerbed-'+i}>
                                <ellipse cx={bx} cy={by} rx="9" ry="5" fill="#477a3e" stroke="#d5dca0" strokeWidth="1.2"/>
                                <circle cx={bx-4} cy={by-1} r="2" fill={i%2?'#f18ab2':'#f6d05a'}/>
                                <circle cx={bx+1} cy={by-2} r="2" fill="#fff0d0"/>
                                <circle cx={bx+5} cy={by+1} r="2" fill="#e86b85"/>
                              </g>)}
                              {[[47,58],[80,116],[31,93],[97,91]].map(([bx,by],i)=><g key={'park-bench-3d-'+i}>
                                <path d={'M'+(bx-5)+' '+by+'h10'} stroke="#744d31" strokeWidth="3.5" strokeLinecap="round"/>
                                <path d={'M'+(bx-4)+' '+(by-2)+'v5M'+(bx+4)+' '+(by-2)+'v5'} stroke="#e2c99a" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M3 9L3 166M127 9V166" stroke="#dce8c3" strokeWidth="1.5" opacity=".8"/>
                              {Array.from({length:8},(_,i)=><g key={'park-lamp-'+i}>
                                <path d={'M'+(8+i*16)+' '+(i%2?7:168)+'v-8'} stroke="#4a4b40" strokeWidth="1.5"/>
                                <circle cx={8+i*16} cy={i%2?7:160} r="2.5" fill="#fff2b0" stroke="#786c50" strokeWidth="1"/>
                              </g>)}
                            </g>}
                            {type==='taxi'&&<g className="taxi-dispatch-office-3d">
                              <path d="M3 141L29 121H118L93 158H3Z" fill="#a5ad91" stroke="#d8d0b8" strokeWidth="2"/>
                              <path d="M9 134L31 120H113L92 143H9Z" fill="#6c9659"/>
                              <path d="M16 78H92V137H16Z" fill="#e4d4bd" stroke="#827467" strokeWidth="2"/>
                              <path d="M92 78L115 61V122L92 137Z" fill="#c6ad90" stroke="#827467" strokeWidth="2"/>
                              <path d="M9 78L34 52H115L92 78Z" fill="#f4e7d2" stroke="#92806d" strokeWidth="2"/>
                              <path d="M16 87H92V94H16Z" fill="#43a7a5"/>
                              <path d="M16 116H92V124H16Z" fill="#d2a35a"/>
                              <path d="M92 87L115 70V78L92 94Z" fill="#318c91"/>
                              <path d="M92 116L115 99V107L92 124Z" fill="#bd914f"/>
                              {Array.from({length:3},(_,i)=><g key={'taxi-office-window-'+i}>
                                <rect x={22+i*22} y="98" width="16" height="15" rx="1" fill="#78b8c5" stroke="#f4e9d8" strokeWidth="2"/>
                                <path d={'M'+(30+i*22)+' 98V113'} stroke="#d9eeee" strokeWidth="1.5"/>
                              </g>)}
                              <path d="M98 97L111 87V114L98 124Z" fill="#76b7c1" stroke="#eee5d4" strokeWidth="1.5"/>
                              <rect x="43" y="124" width="26" height="13" fill="#58757a" stroke="#f2e7d5" strokeWidth="2"/>
                              <path d="M56 124V137" stroke="#e0e9df" strokeWidth="1.5"/>
                              <path d="M14 78L34 54H93V78Z" fill="#eadac2" stroke="#a48d70" strokeWidth="2"/>
                              <path d="M15 46L34 28H95V53H15Z" fill="#f0c044" stroke="#9e702e" strokeWidth="2"/>
                              <rect x="20" y="32" width="68" height="18" rx="2" fill="#f2bd35" stroke="#986c2b" strokeWidth="1.5"/>
                              <text x="54" y="44" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#342b1d">اداره تاکسیرانی</text>
                              <path d="M25 53H88" stroke="#f8e6b5" strokeWidth="3"/>
                              <path d="M32 18V69" stroke="#776b50" strokeWidth="2"/>
                              <path d="M34 20L52 26L34 33Z" fill="#fff" stroke="#b8b2a1" strokeWidth="1"/>
                              <path d="M34 25H52" stroke="#23945a" strokeWidth="3"/>
                              <path d="M34 31H52" stroke="#d34a43" strokeWidth="3"/>
                              <path d="M32 20L32 32" stroke="#d6d1c5" strokeWidth="1"/>
                              <rect x="35" y="12" width="24" height="10" rx="2" fill="#5f6b6d" stroke="#ded5c2" strokeWidth="1.5"/>
                              <circle cx="47" cy="17" r="3" fill="#39484a"/>
                              <path d="M72 18L85 11L98 18L85 25Z" fill="#2d78b5" stroke="#e0e8df" strokeWidth="1.5"/>
                              <path d="M76 17L85 13L93 17L84 22Z" fill="#8bc5df"/>
                              <path d="M5 145H97" stroke="#eee3ce" strokeWidth="3"/>
                              {[[14,119],[108,126],[20,145],[101,145],[10,91],[112,91]].map(([tx,ty],i)=><g key={'taxi-landscape-'+i}>
                                <circle cx={tx} cy={ty+5} r="7" fill="#365b37" opacity=".3"/>
                                <circle cx={tx} cy={ty} r={i<2?9:6} fill={i%2?'#4b8548':'#61964e'} stroke="#b2cc87" strokeWidth="1.3"/>
                                <circle cx={tx-2} cy={ty-3} r="2.5" fill="#91b96b"/>
                              </g>)}
                              <path d="M7 139L29 122H41L24 148Z" fill="#d7d0c0"/>
                              <path d="M79 141L98 124H113L97 149Z" fill="#d7d0c0"/>
                              <g transform="translate(14 145) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#f0bf35" stroke="#62543a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8d1d8" stroke="#62543a" strokeWidth="2"/>
                                <rect x="34" y="-25" width="13" height="5" rx="1" fill="#f7dc6d"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(72 145) scale(.43)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e9b72e" stroke="#62543a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#a8d1d8" stroke="#62543a" strokeWidth="2"/>
                                <rect x="34" y="-25" width="13" height="5" rx="1" fill="#f7dc6d"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                            </g>}
                            {type==='realtor'&&<g className="realtor-office-3d">
                              <path d="M5 140L30 121H116L92 157H5Z" fill="#b9a98d" stroke="#e5d7bd" strokeWidth="2"/>
                              <path d="M10 133L31 120H113L92 141H10Z" fill="#d9d4c7"/>
                              <path d="M17 76H91V137H17Z" fill="#d8c6ae" stroke="#776b61" strokeWidth="2"/>
                              <path d="M91 76L113 60V122L91 137Z" fill="#b58a68" stroke="#776b61" strokeWidth="2"/>
                              <path d="M10 76L34 51H113L91 76Z" fill="#f1e4d3" stroke="#88776b" strokeWidth="2"/>
                              <path d="M17 85H91V93H17Z" fill="#236fa7"/>
                              <path d="M17 115H91V123H17Z" fill="#df8741"/>
                              <path d="M91 85L113 69V77L91 93Z" fill="#1e5c92"/>
                              <path d="M91 115L113 99V107L91 123Z" fill="#c76f34"/>
                              <rect x="24" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <rect x="46" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <rect x="68" y="98" width="16" height="15" fill="#75b9d0" stroke="#f3e7d4" strokeWidth="2"/>
                              <path d="M32 98V113M54 98V113M76 98V113" stroke="#d7eef0" strokeWidth="1.5"/>
                              <rect x="43" y="124" width="24" height="13" fill="#355d72" stroke="#f1e6d5" strokeWidth="2"/>
                              <path d="M55 124V137" stroke="#dce8df" strokeWidth="1.5"/>
                              <path d="M14 76L30 59H95V76Z" fill="#f5eee2" stroke="#a78b6c" strokeWidth="2"/>
                              <path d="M20 78L20 53L38 35L58 53V78Z" fill="#2d78ad" stroke="#f2d18a" strokeWidth="3"/>
                              <path d="M16 53L38 30L61 53" fill="none" stroke="#f1b94c" strokeWidth="6" strokeLinejoin="round"/>
                              <rect x="24" y="56" width="29" height="19" rx="2" fill="#2373aa" stroke="#f7cf69" strokeWidth="3"/>
                              <text x="38.5" y="70" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#fff4d5">املاک</text>
                              <path d="M22 80H87" stroke="#f4bd4c" strokeWidth="5"/>
                              <rect x="26" y="79" width="60" height="17" rx="2" fill="#2373aa" stroke="#f5d078" strokeWidth="2"/>
                              <text x="56" y="86" textAnchor="middle" fontSize="5.8" fontWeight="bold" fill="#fff">مشاور املاک</text>
                              <text x="56" y="93" textAnchor="middle" fontSize="4.7" fontWeight="bold" fill="#ffe18b">REAL ESTATE</text>
                              <path d="M96 98L109 89V111L96 120Z" fill="#2773a5" stroke="#e8d9bf" strokeWidth="2"/>
                              <path d="M99 103L104 99L109 103L104 107Z" fill="#f3c35b"/>
                              <rect x="31" y="18" width="26" height="14" rx="2" fill="#6c7780" stroke="#e8dfd1" strokeWidth="2"/>
                              <circle cx="44" cy="25" r="5" fill="#414b53" stroke="#d7d9d3" strokeWidth="1.5"/>
                              <path d="M40 25H48M44 21V29" stroke="#b8c2c1" strokeWidth="1"/>
                              <path d="M71 23L83 15L96 23L84 31Z" fill="#2d77b5" stroke="#dce8e7" strokeWidth="1.5"/>
                              <path d="M75 22L83 17L90 22L82 27Z" fill="#8bc5df"/>
                              <path d="M10 142H94" stroke="#f4ead8" strokeWidth="3"/>
                              {[[15,119],[105,126],[20,145],[101,145]].map(([tx,ty],i)=><g key={'realtor-landscape-'+i}>
                                <circle cx={tx} cy={ty+5} r="7" fill="#365b37" opacity=".3"/>
                                <circle cx={tx} cy={ty} r="7" fill={i%2?'#4c8546':'#61944e'} stroke="#a8c77d" strokeWidth="1.3"/>
                              </g>)}
                              <g transform="translate(7 146) scale(.31)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#2889c5" stroke="#52636a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#52636a" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <g transform="translate(78 146) scale(.31)">
                                <path d="M0 0L17 -13H65L81 0V17H0Z" fill="#e7a5d1" stroke="#52636a" strokeWidth="2"/>
                                <path d="M17 -13L28 -25H57L65 -13Z" fill="#b8dce2" stroke="#52636a" strokeWidth="2"/>
                                <circle cx="18" cy="17" r="7" fill="#30383b"/><circle cx="65" cy="17" r="7" fill="#30383b"/>
                              </g>
                              <path d="M5 148L17 140L27 148" fill="none" stroke="#e8dfcc" strokeWidth="2"/>
                            </g>}
                            {type==='factory'&&<g className="factory-animated-visual">
                              <path d="M9 132L30 113H112L91 150H9Z" fill="#aeb49e"/>
                              <path d="M24 80L48 62V79L70 62V79L91 62V139H24Z" fill="#8a9690" stroke="#d7d8c6" strokeWidth="3"/>
                              <path d="M34 62V35H48V62M77 62V27H91V62" fill="#687c7a" stroke="#d7d8c6" strokeWidth="3"/>
                              <g className="factory-smoke" fill="#d9dfd6" pointerEvents="none">
                                <circle className="smoke-puff smoke-puff-one" cx="41" cy="31" r="5"/>
                                <circle className="smoke-puff smoke-puff-two" cx="84" cy="23" r="4.5"/>
                                <circle className="smoke-puff smoke-puff-three" cx="45" cy="25" r="3.5"/>
                              </g>
                              <rect x="37" y="98" width="17" height="22" fill="#385a61"/>
                              <rect x="65" y="98" width="17" height="22" fill="#385a61"/>
                              <path d="M24 83H91" stroke="#e0b85d" strokeWidth="4"/>
                            </g>}
                            {type==='club'&&<g className="nightclub-3d-reference" transform="translate(0 -25) scale(1 1.17)">
                              <path d="M1 143L26 119H119L96 160H1Z" fill="#343a48" stroke="#b8a9b5" strokeWidth="2"/>
                              <path d="M7 139L29 119H113L91 151H7Z" fill="#343b43" stroke="#d4c7b7" strokeWidth="1.5"/>
                              <path d="M14 135L35 115H108L88 146H14Z" fill="#303345" stroke="#c6a9c2" strokeWidth="2"/>
                              <path d="M22 75Q22 52 43 48L85 48L101 61V126L83 139H27Q20 135 20 124Z" fill="#252c48" stroke="#e0b2d7" strokeWidth="2.5"/>
                              <path d="M22 75Q22 55 42 51L63 51V125Q63 136 52 136H28Q20 132 20 122Z" fill="#203d59" stroke="#c77ce7" strokeWidth="2"/>
                              <path d="M63 51H86L101 62V124L84 137H63Z" fill="#172944" stroke="#b87be2" strokeWidth="2"/>
                              <path d="M27 81Q28 62 44 59H59V123Q59 131 51 131H31Q26 128 26 120Z" fill="#275b7b" stroke="#7ee5f2" strokeWidth="1.5"/>
                              <path d="M31 83Q33 66 46 64H57V121Q57 127 50 127H34Z" fill="#326c8d"/>
                              <path d="M64 59H83L96 68V119L82 130H64Z" fill="#263e61" stroke="#8fd7e9" strokeWidth="1.5"/>
                              <path d="M29 91Q43 84 58 91M29 108Q43 101 58 108M66 91H94M66 109H94" stroke="#a8e7f2" strokeWidth="1.4" opacity=".8"/>
                              {Array.from({length:6},(_,i)=><g key={'club-dancer-'+i}>
                                <circle cx={33+i*9} cy={105+(i%2)*3} r="2.1" fill="#16182a"/>
                                <path d={'M'+(33+i*9)+' '+(108+(i%2)*3)+'v9m0 -6l-3 4m3 -4l3 3m-3 3l-2 5m2 -5l3 5'} stroke="#17172a" strokeWidth="2" strokeLinecap="round"/>
                              </g>)}
                              <path d="M18 72Q18 47 43 43H84Q105 44 107 65" fill="none" stroke="#e94de9" strokeWidth="5"/>
                              <path d="M18 72Q18 47 43 43H84Q105 44 107 65" fill="none" stroke="#ffb5ff" strokeWidth="1.4"/>
                              <path d="M21 123H102" stroke="#ed4be9" strokeWidth="4"/>
                              <path d="M29 48L47 31H94L106 45L91 60H45Z" fill="#202a45" stroke="#d6b1d5" strokeWidth="2"/>
                              <path d="M42 43L53 33H91L100 44L88 54H48Z" fill="#252d4a"/>
                              <path d="M54 31L61 21H94L104 32L94 43H58Z" fill="#293451" stroke="#a879c8" strokeWidth="1.5"/>
                              <path d="M77 26H102L111 36L101 47H78Z" fill="#242b47" stroke="#e9b5e5" strokeWidth="2"/>
                              <path d="M83 31H106L111 37L103 45H83Z" fill="#302b50"/>
                              <path d="M84 34L94 30L101 34L94 40Z" fill="none" stroke="#f04bea" strokeWidth="2"/>
                              <path d="M90 29L96 40L102 29" fill="none" stroke="#ff73f4" strokeWidth="2"/>
                              <path d="M91 41H108" stroke="#f65cf0" strokeWidth="2"/>
                              <text x="94" y="52" textAnchor="middle" fontSize="10" fontWeight="900" fill="#ff75f4" stroke="#8b329b" strokeWidth=".5">CLUB</text>
                              <path d="M72 138H96V151H72Z" fill="#a62f49" stroke="#e9c3a0" strokeWidth="1.5"/>
                              <path d="M77 138V151M84 138V151M91 138V151" stroke="#f2d6c5" strokeWidth="1"/>
                              <path d="M75 137L85 127L96 137" fill="#f3d9b4" stroke="#c9a477" strokeWidth="1.5"/>
                              <path d="M12 132L12 107M112 132L112 104" stroke="#74553c" strokeWidth="3"/>
                              <path d="M12 108Q-1 99 4 91Q12 96 14 103Q17 91 26 91Q25 102 15 108Q26 105 29 113Q19 116 12 108" fill="#37935d" stroke="#21694b" strokeWidth="1"/>
                              <path d="M112 105Q99 96 103 87Q112 93 114 100Q119 87 127 89Q125 100 115 106Q126 103 129 111Q119 114 112 105" fill="#37935d" stroke="#21694b" strokeWidth="1"/>
                              {[[17,140],[106,139],[39,147],[59,146]].map(([x,y],i)=><g key={'club-shrub-'+i}>
                                <circle cx={x} cy={y} r="5" fill="#34794a"/><circle cx={x-2} cy={y-2} r="3" fill="#69b65b"/>
                              </g>)}
                              {[[10,119],[108,120],[31,151],[101,151]].map(([x,y],i)=><g key={'club-lamp-'+i}>
                                <path d={'M'+x+' '+y+'v-12'} stroke="#3b3e4c" strokeWidth="2"/>
                                <circle cx={x} cy={y-13} r="2.8" fill="#fff0b0" stroke="#c8a86d" strokeWidth="1"/>
                              </g>)}
                              {/* Added upper storey bands and layered violet/blue neon trim. */}
                              <path d="M24 78H99M24 98H99M24 118H99" stroke="#8c4cff" strokeWidth="2.8" opacity=".92"/>
                              <path d="M25 79H98M25 99H98M25 119H98" stroke="#4bdcff" strokeWidth="1.1" opacity=".95"/>
                              <path d="M20 74Q20 50 43 46H84Q103 47 105 67" fill="none" stroke="#a34dff" strokeWidth="3.5" opacity=".95"/>
                              <path d="M22 135H101" stroke="#36cfff" strokeWidth="3.2" opacity=".95"/>
                              {Array.from({length:4},(_,i)=><g key={'club-extra-floor-'+i}>
                                <rect x={31+i*16} y={65+(i%2)*2} width="8" height="9" rx="1" fill="#80dfff" opacity=".9"/>
                                <rect x={31+i*16} y={86+(i%2)*2} width="8" height="9" rx="1" fill="#a77aff" opacity=".92"/>
                              </g>)}
                              <path d="M20 70L14 76V126M102 68L109 74V122" fill="none" stroke="#35cfff" strokeWidth="2.5" opacity=".9"/>
                              <path d="M24 143H98" stroke="#bd5cff" strokeWidth="3" opacity=".95"/>
                            </g>}
                            {type==='casino'&&<g className="casino-tower-3d" transform="translate(0 -24) scale(1 1.16)">
                              <path d="M1 146L28 119H119L96 163H1Z" fill="#39433d" stroke="#c6a45e" strokeWidth="2"/>
                              <path d="M8 142L31 121H113L92 154H8Z" fill="#344c3c" stroke="#7d9a57" strokeWidth="2"/>
                              <path d="M14 137L34 119H109L91 148H14Z" fill="#252c43" stroke="#e9b64d" strokeWidth="2"/>
                              <path d="M34 47Q34 34 47 34H79Q93 34 93 48V121Q93 137 79 137H47Q33 137 33 121Z" fill="#17264b" stroke="#e6a936" strokeWidth="3"/>
                              <path d="M93 48L109 37V115L93 130Z" fill="#151f3e" stroke="#b77c2c" strokeWidth="2"/>
                              <path d="M39 49Q39 40 48 40H78Q87 40 87 49V122Q87 130 78 130H48Q39 130 39 122Z" fill="#243f70"/>
                              <path d="M40 57H87M40 80H87M40 103H87M40 124H87" stroke="#e7ad3f" strokeWidth="3.5"/>
                              {Array.from({length:5},(_,i)=><g key={'casino-window-column-'+i}>
                                <path d={'M'+(44+i*9)+' 58V76M'+(44+i*9)+' 82V99M'+(44+i*9)+' 105V121'} stroke="#76c5e0" strokeWidth="4" opacity=".9"/>
                                <path d={'M'+(45+i*9)+' 58V76M'+(45+i*9)+' 82V99M'+(45+i*9)+' 105V121'} stroke="#d7f0f3" strokeWidth="1" opacity=".8"/>
                              </g>)}
                              <path d="M28 66Q16 72 16 88V119Q16 132 30 136" fill="none" stroke="#eab545" strokeWidth="7"/>
                              <path d="M28 66Q16 72 16 88V119Q16 132 30 136" fill="none" stroke="#fff0a0" strokeWidth="1.8"/>
                              <path d="M88 66Q103 70 103 88V113" fill="none" stroke="#eab545" strokeWidth="6"/>
                              <path d="M31 38Q31 27 44 27H82Q96 27 96 40V48H31Z" fill="#1d315d" stroke="#f0c04e" strokeWidth="3"/>
                              <path d="M40 29H87V37H40Z" fill="#31518a"/>
                              <circle cx="64" cy="33" r="10" fill="#dcae45" stroke="#fff0a2" strokeWidth="2"/>
                              <text x="64" y="37" textAnchor="middle" fontSize="12" fontWeight="900" fill="#273455">♠</text>
                              <path d="M57 27V10M64 27V3M71 27V13" stroke="#f6c64e" strokeWidth="2.5" strokeLinecap="round"/>
                              <circle cx="64" cy="3" r="2" fill="#fff3ac"/>
                              <path d="M23 118Q23 105 36 105H91Q105 105 105 119V139H23Z" fill="#272b4a" stroke="#edb642" strokeWidth="3"/>
                              <path d="M27 117Q27 109 38 109H89Q101 109 101 119V124H27Z" fill="#4a2867" stroke="#f079d9" strokeWidth="2"/>
                              <path d="M29 123H100" stroke="#ff9ce8" strokeWidth="2"/>
                              <path d="M27 126H101V139H27Z" fill="#dca73c" stroke="#fff0a0" strokeWidth="2"/>
                              <rect x="34" y="127" width="60" height="10" rx="3" fill="#35204f" stroke="#f18ee7" strokeWidth="1.5"/>
                              <text x="64" y="135" textAnchor="middle" fontSize="8" fontWeight="900" fill="#ffe17b">CASINO</text>
                              <path d="M39 109L46 99L54 108L62 97L70 108L78 99L88 109" fill="#fff0d6" stroke="#d9a83d" strokeWidth="1.5"/>
                              <path d="M45 103L50 98L55 103L50 108Z" fill="#d94758"/><path d="M59 103L64 98L69 103L64 108Z" fill="#f3f0e5"/><path d="M73 103L78 98L83 103L78 108Z" fill="#25354e"/>
                              <path d="M42 139H86V151H42Z" fill="#e7b44a" stroke="#fff0a0" strokeWidth="2"/>
                              <path d="M47 140V151M56 140V151M65 140V151M74 140V151M83 140V151" stroke="#694a2d" strokeWidth="2"/>
                              <path d="M53 151L64 160L75 151" fill="#b83242" stroke="#f5d477" strokeWidth="2"/>
                              <path d="M27 50Q27 43 35 40L42 39" fill="none" stroke="#f4c85a" strokeWidth="4"/>
                              <path d="M90 41L101 33" stroke="#f4c85a" strokeWidth="4"/>
                              {[[15,129],[112,128],[20,148],[105,148]].map(([x,y],i)=><g key={'casino-palm-'+i}>
                                <path d={'M'+x+' '+(y+10)+'l-1 -13'} stroke="#80613b" strokeWidth="3"/>
                                <path d={'M'+(x-10)+' '+(y-2)+'q8 -12 12 0q8 -13 12 0q-10 -4 -12 5q-5 -7 -12 -5'} fill="#4d9b43" stroke="#2e6e3c" strokeWidth="1"/>
                              </g>)}
                              {[[10,136],[115,137]].map(([x,y],i)=><g key={'casino-fountain-'+i} className="casino-fountain-water">
                                <ellipse cx={x} cy={y+5} rx="10" ry="5" fill="#6aa8c2" stroke="#e4d8ba" strokeWidth="2"/>
                                <path d={'M'+x+' '+y+'q-4 -9 0 -12q4 5 0 12'} fill="none" stroke="#8be5fa" strokeWidth="2"/>
                              </g>)}
                              {[[28,153],[96,153],[13,115],[113,115]].map(([x,y],i)=><g key={'casino-light-'+i}>
                                <path d={'M'+x+' '+y+'v-10'} stroke="#333b48" strokeWidth="2"/>
                                <circle cx={x} cy={y-11} r="3" fill="#ffe58b" stroke="#fff4c4" strokeWidth="1"/>
                              </g>)}
                              <path d="M4 157H97" stroke="#eee0bf" strokeWidth="3"/>
                              {/* Two additional illuminated casino levels and neon edge lighting. */}
                              <path d="M36 64H91M36 84H91M36 105H91" stroke="#8e4cff" strokeWidth="2.8" opacity=".95"/>
                              <path d="M37 66H90M37 86H90M37 107H90" stroke="#39cfff" strokeWidth="1.2" opacity=".98"/>
                              {Array.from({length:5},(_,i)=><g key={'casino-neon-window-'+i}>
                                <rect x={43+i*9} y="67" width="4" height="11" rx="1" fill="#7ce7ff"/>
                                <rect x={43+i*9} y="88" width="4" height="11" rx="1" fill="#c17aff"/>
                              </g>)}
                              <path d="M29 52Q25 55 25 68V119Q25 132 34 137M96 51Q105 57 105 70V117" fill="none" stroke="#a44dff" strokeWidth="3" opacity=".95"/>
                              <path d="M20 116H108" stroke="#38d7ff" strokeWidth="3" opacity=".95"/>
                              <path d="M23 145H101" stroke="#b65cff" strokeWidth="3.5" opacity=".95"/>
                              <path d="M31 39H96" stroke="#43dfff" strokeWidth="2.5" opacity=".9"/>
                            </g>}
                            {type==='tower'&&<g className="mf-skyscraper-3d">
                              {/* Deep podium and cast shadow */}
                              <path d="M3 145L31 119H120L96 164H3Z" fill="#192b31" opacity=".55"/>
                              <path d="M7 139L31 119H116L94 151H7Z" fill="#687c79" stroke="#d7d1b7" strokeWidth="2"/>
                              <path d="M13 134L34 113H111L91 145H13Z" fill="#9ba99d" stroke="#e5ddc5" strokeWidth="2"/>
                              <path d="M19 126L39 108H103L85 137H19Z" fill="#354d55" stroke="#c6d6d1" strokeWidth="2"/>
                              {/* Main tower: front face, right side and roof */}
                              <path d="M39 44L91 44L91 125L39 125Z" fill="#397b8a" stroke="#d8e6df" strokeWidth="2"/>
                              <path d="M91 44L108 32L108 113L91 125Z" fill="#214d5c" stroke="#9bb9b8" strokeWidth="2"/>
                              <path d="M29 44L48 25L108 25L91 44Z" fill="#b9d1c9" stroke="#e2ece2" strokeWidth="2"/>
                              <path d="M48 25L108 25L108 32L48 32Z" fill="#6d9ba0"/>
                              {/* Stepped crown and rooftop mechanical penthouse */}
                              <path d="M47 25V15L57 7H83L92 15V25Z" fill="#477d89" stroke="#d8e6df" strokeWidth="2"/>
                              <path d="M57 15H83V25H57Z" fill="#83b5b7"/>
                              <path d="M67 7V-2M72 7V-8" stroke="#c8d8cf" strokeWidth="2"/>
                              <circle cx="72" cy="-9" r="2" fill="#f3d48b"/>
                              <path d="M39 48L91 48M39 64L91 64M39 80L91 80M39 96L91 96M39 112L91 112" stroke="#c4e0dc" strokeWidth="2" opacity=".85"/>
                              <path d="M91 48L108 36M91 64L108 52M91 80L108 68M91 96L108 84M91 112L108 100" stroke="#86b4b8" strokeWidth="1.8"/>
                              {/* Repeating glazed window bays */}
                              {Array.from({length:5},(_,i)=><g key={'tower-floor-'+i}>
                                <path d={'M'+(44+i*9)+' 51V61M'+(44+i*9)+' 67V77M'+(44+i*9)+' 83V93M'+(44+i*9)+' 99V109'} stroke="#a9dce2" strokeWidth="4"/>
                                <path d={'M'+(45+i*9)+' 51V61M'+(45+i*9)+' 67V77M'+(45+i*9)+' 83V93M'+(45+i*9)+' 99V109'} stroke="#e3f3eb" strokeWidth="1" opacity=".8"/>
                              </g>)}
                              <path d="M39 44V125M91 44V125" stroke="#e1e9dd" strokeWidth="2"/>
                              <path d="M98 41V119" stroke="#8ab7b9" strokeWidth="1.5" opacity=".8"/>
                              {/* Illuminated crown band and corner highlights */}
                              <path d="M38 43H92" stroke="#f0d58f" strokeWidth="3"/>
                              <path d="M39 122H91L103 114" fill="none" stroke="#f0d58f" strokeWidth="3"/>
                              {/* Podium glazing and grand entrance */}
                              <path d="M27 126L43 110H91L78 132H27Z" fill="#254b58" stroke="#d6e0d2" strokeWidth="1.5"/>
                              <path d="M34 124L45 113H55L47 126Z" fill="#9bd1d4"/>
                              <path d="M58 126L67 113H78L70 126Z" fill="#8bc3cc"/>
                              <path d="M79 126L87 113H94L87 126Z" fill="#6ba6b3"/>
                              <path d="M51 127L61 115H73L65 130Z" fill="#172f3b" stroke="#e6d9b8" strokeWidth="1.5"/>
                              <path d="M47 132L65 132L72 139H40Z" fill="#d9c9a8" stroke="#8d8d78" strokeWidth="1.5"/>
                              <path d="M30 141H96" stroke="#f1e4c5" strokeWidth="3"/>
                              {/* Architectural lighting */}
                              <path d="M36 47V119M94 45L105 37V110" stroke="#f5d58b" strokeWidth="1.5" opacity=".8"/>
                              <circle cx="45" cy="134" r="2" fill="#ffe5a0"/>
                              <circle cx="84" cy="134" r="2" fill="#ffe5a0"/>
                            </g>}
                            <text x="65" y="169" textAnchor="middle" fontSize="10" fontWeight="bold" letterSpacing=".6" fill="#f5edda" stroke="#26352a" strokeWidth="2" paintOrder="stroke">{labels[type]}</text>
                          </g>;
                        })}
                        <g transform={'translate('+(x+8)+' '+(y-25)+')'}>
                          <rect width="100" height="22" rx="8" fill="#14251f" stroke="#dfc28c" strokeWidth="2"/>
                          <text x="50" y="15" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#fff0cc">{c+1}-{r+1}</text>
                        </g>
                      </g>;
                    })()}
                  </g>
                  {!(r===0&&c===2)&&<g className="block-internal-alleys">
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="#303936" strokeWidth="14"/>
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="url(#nc-asphalt-grain)" strokeWidth="10" opacity=".62" pointerEvents="none"/>
                    <path d={'M'+(x+150)+' '+(y+5)+'V'+(y+h-5)+' M'+(x+5)+' '+(y+195)+'H'+(x+w-5)} stroke="#c9bd99" strokeWidth="1.8" strokeDasharray="9 10" opacity=".85"/>
                  </g>}
                </g>;
              }))}
              {Array.from({length:5},(_,i)=>{
                const y=350+i*430+390;
                return <g key={'nexora-cross-street-'+i}>
                  <rect x="270" y={y} width="2060" height="40" fill="#252d2a"/>
                  <rect x="270" y={y+1} width="2060" height="38" fill="url(#nc-asphalt-grain)" opacity=".76" pointerEvents="none"/>
                  <path d={'M285 '+(y+20)+'H2315'} stroke="#c8bc98" strokeWidth="2" strokeDasharray="18 22" opacity=".7"/>
                </g>;
              })}
              {Array.from({length:5},(_,i)=>{
                const x=330+i*332+300;
                return <g key={'nexora-side-street-'+i}>
                  <rect x={x} y="300" width="32" height="2640" fill="#252d2a"/>
                  <rect x={x+1} y="300" width="30" height="2640" fill="url(#nc-asphalt-grain)" opacity=".76" pointerEvents="none"/>
                  <path d={'M'+(x+16)+' 310V2930'} stroke="#c8bc98" strokeWidth="2" strokeDasharray="18 22" opacity=".7"/>
                </g>;
              })}
            </g>
            <g className="city-curb-network" pointerEvents="none" opacity=".78">
              {Array.from({length:7},(_,i)=>{
                const x=300+i*332;
                return <path key={'nexora-curb-v-'+i} d={'M'+x+' 320V2880'} stroke="#bdb28f" strokeWidth="3"/>;
              })}
              {Array.from({length:7},(_,i)=>{
                const y=320+i*430;
                return <path key={'nexora-curb-h-'+i} d={'M300 '+y+'H2300'} stroke="#bdb28f" strokeWidth="3"/>;
              })}
            </g>
          </g>
          <path d="M470 105 Q650 55 820 105 Q1010 50 1190 95 Q1380 45 1570 100 Q1770 55 1940 120 Q2290 170 2440 470 Q2500 650 2450 850 Q2510 1040 2455 1240 Q2510 1450 2450 1660 Q2500 1880 2440 2070 Q2500 2320 2350 2580 Q2240 2800 1980 2920 Q1780 3020 1570 2990 Q1350 3080 1160 3015 Q950 3090 770 3015 Q500 3060 290 2860 Q95 2670 145 2420 Q80 2200 140 1990 Q80 1780 140 1570 Q75 1360 135 1150 Q70 920 150 710 Q120 420 300 230 Q380 145 470 105Z" fill="none" stroke="#f3e7c6" strokeWidth="7" strokeLinejoin="round" opacity=".72" pointerEvents="none"/>
          <g fill="none" stroke="#d8eee4" strokeWidth="5" opacity=".35">
            <path d="M80 520q60 -38 120 0M2390 610q70 -40 130 0M70 2520q70 -42 140 0M2280 2860q80 -38 160 0"/>
          </g>
                  <g className="city-traffic-signals" pointerEvents="none">
            {intersectionSignals.map(signal=><g key={'traffic-signal-'+signal.id}>
              {[0,1,2,3].map(direction=>{
                const state=signalFor(signal.id,direction,trafficSignalTime);
                const positions=[[-25,-25],[25,-25],[25,25],[-25,25]];
                const [sx,sy]=positions[direction];
                return <g key={'signal-head-'+direction} transform={'translate('+(signal.x+sx)+' '+(signal.y+sy)+') rotate('+(direction*90)+')'}>
                  <path d="M0 13V21" stroke="#424c50" strokeWidth="3"/>
                  <rect x="-5.5" y="-7" width="11" height="23" rx="3" fill="#20282d" stroke="#b7c1bd" strokeWidth="1"/>
                  <circle cx="0" cy="-2" r="2.5" fill={state==='red'?'#ff4944':'#693b39'}/>
                  <circle cx="0" cy="4.5" r="2.5" fill={state==='yellow'?'#ffd34d':'#66572e'}/>
                  <circle cx="0" cy="11" r="2.5" fill={state==='green'?'#42d66b':'#31583d'}/>
                </g>;
              })}
            </g>)}
          </g>
          <g className="city-traffic" pointerEvents="none">
            {trafficCars.map(car=>{const route=trafficRoutes[car.routeIndex];let d=car.progress%route.total,seg=0;while(seg<route.lengths.length-1&&d>=route.lengths[seg]){d-=route.lengths[seg];seg++;}
              const a=route.points[seg],b=route.points[(seg+1)%route.points.length],len=route.lengths[seg]||1,t=d/len,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,angle=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI;
              return <g key={car.id} transform={"translate("+x+" "+y+") rotate("+angle+")"} className="city-traffic-car">
                <ellipse cx="0" cy="5" rx="17" ry="8" fill="#101817" opacity=".35"/>
                <ellipse cx="-8" cy="-6.5" rx="4" ry="2.2" fill="#101316" stroke="#657078" strokeWidth=".65"/>
                <ellipse cx="8" cy="-6.5" rx="4" ry="2.2" fill="#101316" stroke="#657078" strokeWidth=".65"/>
                <ellipse cx="-8" cy="6.5" rx="4" ry="2.2" fill="#101316" stroke="#657078" strokeWidth=".65"/>
                <ellipse cx="8" cy="6.5" rx="4" ry="2.2" fill="#101316" stroke="#657078" strokeWidth=".65"/>
                <rect x="-15" y="-7" width="30" height="14" rx="5" fill="#202a31" stroke="#10171c" strokeWidth="1.5"/>
                <path d="M-9 -6L-5 -10H7L11 -6V6H-9Z" fill={car.color} stroke="#26343b" strokeWidth="1"/>
                <path d="M-5 -8H6L9 -4H-8Z" fill="#a9d8e6" stroke="#4b6670" strokeWidth=".8"/>
                <path d="M-7 4H8L5 7H-5Z" fill="#8fbac6" opacity=".9"/>
                <path d="M-2 -8L-1 -4V5" fill="none" stroke="#e4f0e9" strokeOpacity=".35" strokeWidth=".65"/>
                <path d="M-8 -5L-5 -8H5L8 -5" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth=".8"/>
                <path d="M-10 1H9" fill="none" stroke="#17252a" strokeOpacity=".38" strokeWidth=".55"/>
                <rect x="11" y="-5" width="3" height="3" rx="1" fill={isNight?"#fff1b1":"#dce8df"}/><rect x="11" y="2" width="3" height="3" rx="1" fill={isNight?"#fff1b1":"#dce8df"}/>
                <rect x="-15" y="-5" width="2.5" height="3" rx=".8" fill="#f35a52"/><rect x="-15" y="2" width="2.5" height="3" rx=".8" fill="#f35a52"/>
                {isNight&&<g><path d="M14 -5L52 -15L52 -2L14 -1Z" fill="#fff2b0" opacity=".2"/><path d="M14 1L52 2L52 15L14 5Z" fill="#fff2b0" opacity=".2"/><circle cx="14" cy="-4" r="2" fill="#fff7c9"/><circle cx="14" cy="4" r="2" fill="#fff7c9"/></g>}
              </g>;
            })}
          </g>

          {/* MF GRAPHICS STAGE 17 · permanent south-coast harbor, piers and vessel fleet */}
          <g className="mf-harbor" pointerEvents="none" transform="translate(0 350)">
            <g className="mf-harbor-water">
              <path d="M1040 3008q170 -42 310 8t300 -2q170 -36 340 12t250 -4" fill="none" stroke="#7fc2c5" strokeWidth="9" opacity=".24"/>
              <path d="M1080 3072q120 -28 240 5m410 -16q120 -26 240 8m-820 74q100 -20 190 4m570 -8q105 -25 200 2" fill="none" stroke="#c5e8df" strokeWidth="4" strokeLinecap="round" opacity=".34"/>
            </g>
            <g className="mf-harbor-quay">
              <path d="M1510 2848L1698 2825L1738 2864L1550 2890Z" fill="#a6a18a" stroke="#e0d2ae" strokeWidth="5"/>
              <path d="M1550 2890L1738 2864L1738 2890L1550 2917Z" fill="#555e58" stroke="#303b37" strokeWidth="3"/>
              <path d="M1525 2858L1694 2838" stroke="#f5e7c4" strokeWidth="3" opacity=".8"/>
              <g fill="#e0c99a" stroke="#675c45" strokeWidth="2">
                <rect x="1545" y="2845" width="12" height="12" rx="2"/><rect x="1690" y="2828" width="12" height="12" rx="2"/>
              </g>
            </g>
            <g className="mf-harbor-pier">
              <path d="M1600 2867L1685 2855L1705 3040L1620 3054Z" fill="#76583e" stroke="#342e27" strokeWidth="7"/>
              <path d="M1610 2874L1676 2865L1695 3031L1629 3041Z" fill="#b68c5d" stroke="#e2c28d" strokeWidth="4"/>
              <path d="M1620 2894L1681 2886M1624 2924L1685 2916M1628 2954L1689 2946M1632 2984L1693 2976M1636 3014L1697 3006" stroke="#6c4d32" strokeWidth="4" opacity=".85"/>
              <path d="M1604 2950L1455 2969L1446 3017L1610 2996Z" fill="#9d7950" stroke="#4d4031" strokeWidth="6"/>
              <path d="M1690 2941L1840 2922L1850 2970L1696 2991Z" fill="#9d7950" stroke="#4d4031" strokeWidth="6"/>
              <path d="M1614 2877L1625 2875L1645 3048L1634 3050ZM1670 2868L1681 2866L1701 3039L1690 3041" fill="#4b3c2d" opacity=".9"/>
              <g className="mf-harbor-piles" fill="#493c30" stroke="#c3a274" strokeWidth="2">
                <path d="M1454 2975l12 -2l7 83l-12 2Z"/><path d="M1829 2929l12 -2l7 83l-12 2Z"/>
                <path d="M1617 3004l12 -2l7 83l-12 2Z"/><path d="M1683 2994l12 -2l7 83l-12 2Z"/>
              </g>
              <g className="mf-harbor-lamps">
                <g transform="translate(1588 2898)"><path d="M0 0V-38" stroke="#293431" strokeWidth="5"/><path d="M-10 -39H10L7 -31H-7Z" fill="#e8d49e" stroke="#5a5140" strokeWidth="2"/><circle cy="-35" r="10" fill="#ffe6a5" opacity=".22"/></g>
                <g transform="translate(1705 2970)"><path d="M0 0V-38" stroke="#293431" strokeWidth="5"/><path d="M-10 -39H10L7 -31H-7Z" fill="#e8d49e" stroke="#5a5140" strokeWidth="2"/><circle cy="-35" r="10" fill="#ffe6a5" opacity=".22"/></g>
                <g transform="translate(1474 2990)"><path d="M0 0V-32" stroke="#293431" strokeWidth="4"/><path d="M-8 -33H8L6 -26H-6Z" fill="#e8d49e" stroke="#5a5140" strokeWidth="2"/></g>
                <g transform="translate(1832 2945)"><path d="M0 0V-32" stroke="#293431" strokeWidth="4"/><path d="M-8 -33H8L6 -26H-6Z" fill="#e8d49e" stroke="#5a5140" strokeWidth="2"/></g>
              </g>
            </g>

            {/* MF GRAPHICS STAGE 19 · isometric port logistics yard */}
            <g className="mf-port-warehouse">
              <path d="M1218 2810L1370 2768L1512 2810L1358 2857Z" fill="#253b3d" opacity=".34"/>
              <path d="M1232 2760L1364 2720L1490 2760L1357 2804Z" fill="#b8a889" stroke="#5c6258" strokeWidth="5"/>
              <path d="M1232 2760L1357 2804V2880L1232 2836Z" fill="#68766c" stroke="#35443f" strokeWidth="5"/>
              <path d="M1357 2804L1490 2760V2837L1357 2880Z" fill="#465b58" stroke="#293b39" strokeWidth="5"/>
              <path d="M1232 2760L1364 2720L1490 2760L1357 2804Z" fill="#d2c19c" stroke="#6e715f" strokeWidth="4"/>
              <path d="M1250 2763L1364 2730L1470 2763L1357 2795Z" fill="#89958a" opacity=".72"/>
              <path d="M1260 2770L1357 2799V2870M1290 2751L1290 2780M1320 2742L1320 2790M1390 2730V2795M1420 2740V2785M1450 2750V2775" fill="none" stroke="#d9d0b5" strokeWidth="3" opacity=".62"/>
              <path d="M1260 2798L1328 2820V2853L1260 2831Z" fill="#263c43" stroke="#d6c49c" strokeWidth="4"/>
              <path d="M1270 2803L1318 2819V2840L1270 2825Z" fill="#8dbac0"/>
              <path d="M1380 2813L1468 2784V2818L1380 2848Z" fill="#d1b77e" stroke="#6a604c" strokeWidth="3"/>
              <path d="M1390 2820L1458 2798M1390 2830L1458 2808M1390 2840L1458 2818" stroke="#776d55" strokeWidth="2" opacity=".7"/>
              <path d="M1245 2842L1357 2880L1490 2837" fill="none" stroke="#d9c9a4" strokeWidth="4"/>
              <g fill="#f0d99d"><circle cx="1250" cy="2760" r="4"/><circle cx="1485" cy="2760" r="4"/></g>
            </g>
            <g className="mf-port-container-yard">
              <path d="M1450 2745L1565 2712L1642 2738L1528 2773Z" fill="#182c31" opacity=".28"/>
              <g className="mf-yard-container mf-yard-container-one">
                <path d="M1458 2705L1532 2684L1592 2705L1518 2728Z" fill="#c15c43" stroke="#613e36" strokeWidth="3"/>
                <path d="M1458 2705L1518 2728V2761L1458 2738Z" fill="#8e4337" stroke="#513b35" strokeWidth="3"/>
                <path d="M1518 2728L1592 2705V2738L1518 2761Z" fill="#a94c3c" stroke="#513b35" strokeWidth="3"/>
                <path d="M1470 2709V2742M1483 2713V2747M1496 2717V2752M1508 2721V2756M1530 2724V2757M1543 2720V2753M1556 2716V2749M1570 2712V2745" stroke="#e59b79" strokeWidth="2"/>
              </g>
              <g className="mf-yard-container mf-yard-container-two">
                <path d="M1530 2684L1604 2662L1664 2683L1590 2706Z" fill="#3f8790" stroke="#284d55" strokeWidth="3"/>
                <path d="M1530 2684L1590 2706V2739L1530 2717Z" fill="#2e6570" stroke="#284d55" strokeWidth="3"/>
                <path d="M1590 2706L1664 2683V2716L1590 2739Z" fill="#367680" stroke="#284d55" strokeWidth="3"/>
                <path d="M1542 2688V2721M1555 2692V2726M1568 2696V2730M1580 2701V2735M1602 2702V2735M1615 2698V2731M1628 2694V2727M1641 2690V2723" stroke="#9acbd0" strokeWidth="2"/>
              </g>
            </g>
            <g className="mf-port-crane">
              <ellipse cx="1818" cy="2860" rx="82" ry="18" fill="#06171b" opacity=".28"/>
              <path d="M1750 2848L1770 2840L1787 2868L1768 2877Z" fill="#394a49" stroke="#1e302f" strokeWidth="4"/>
              <path d="M1870 2832L1890 2824L1907 2852L1887 2860Z" fill="#394a49" stroke="#1e302f" strokeWidth="4"/>
              <path d="M1768 2850L1787 2718L1810 2718L1802 2857Z" fill="#d2a84e" stroke="#5c4c31" strokeWidth="5"/>
              <path d="M1878 2838L1860 2718L1882 2714L1900 2838Z" fill="#d2a84e" stroke="#5c4c31" strokeWidth="5"/>
              <path d="M1779 2720L1872 2720L1908 2695L1810 2695Z" fill="#e3bc61" stroke="#655333" strokeWidth="5"/>
              <path d="M1810 2695L1908 2695L1945 2711L1845 2711Z" fill="#f0cf79" stroke="#655333" strokeWidth="4"/>
              <path d="M1840 2699L1870 2699L1904 2710L1874 2710Z" fill="#fff0b3" opacity=".55"/>
              <path d="M1784 2730L1802 2730L1798 2828L1780 2832ZM1871 2730L1887 2730L1893 2824L1878 2828Z" fill="#f1c85f" opacity=".45"/>
              <path d="M1768 2780L1890 2780M1772 2810L1895 2810" stroke="#5a4930" strokeWidth="4" opacity=".72"/>
              <path d="M1815 2710L1845 2740L1875 2710" fill="none" stroke="#6b5735" strokeWidth="4"/>
              <g className="mf-crane-trolley">
                <path d="M1825 2703L1847 2703L1854 2718L1818 2718Z" fill="#39494a" stroke="#182b2d" strokeWidth="3"/>
                <circle cx="1826" cy="2703" r="5" fill="#222f30"/><circle cx="1848" cy="2703" r="5" fill="#222f30"/>
                <g className="mf-crane-hoist">
                  <path d="M1836 2718V2770" stroke="#263638" strokeWidth="3"/>
                  <path d="M1821 2770H1851L1847 2782H1825Z" fill="#e0b64f" stroke="#5b4a2d" strokeWidth="3"/>
                  <path d="M1826 2782V2792Q1836 2804 1846 2792V2782" fill="none" stroke="#344447" strokeWidth="4"/>
                  <g className="mf-crane-load">
                    <path d="M1817 2796L1855 2796L1855 2824L1817 2824Z" fill="#c45b43" stroke="#503c34" strokeWidth="3"/>
                    <path d="M1825 2798V2822M1835 2798V2822M1845 2798V2822" stroke="#edaa86" strokeWidth="2"/>
                    <path d="M1814 2794L1858 2794" stroke="#e4c36e" strokeWidth="4"/>
                  </g>
                </g>
              </g>
              <g fill="#fff0b4"><circle cx="1778" cy="2724" r="4"/><circle cx="1884" cy="2724" r="4"/></g>
              <path d="M1775 2696L1785 2688L1795 2696M1915 2700L1925 2692L1935 2700" fill="none" stroke="#d8e0d4" strokeWidth="3"/>
            </g>

            {/* MF GRAPHICS STAGE 20 · animated forklifts, pallets and cargo transfer */}
            <g className="mf-port-forklift mf-port-forklift-one" transform="translate(1390 2870)">
              <ellipse cx="0" cy="20" rx="45" ry="10" fill="#071619" opacity=".32"/>
              <path d="M-35 -3L-10 -12L18 -4L12 17L-31 17Z" fill="#d6a943" stroke="#59472d" strokeWidth="3"/>
              <path d="M-24 -6L-8 -17L10 -11L17 -2L-15 4Z" fill="#e5bf62" stroke="#66512f" strokeWidth="3"/>
              <path d="M-7 -15L7 -20L18 -15L4 -10Z" fill="#8fbcc5" stroke="#435b5e" strokeWidth="2"/>
              <path d="M-31 1L-17 7L-17 15L-31 12Z" fill="#a77c35"/>
              <path d="M20 -13L26 -13L27 18L21 18Z" fill="#394849" stroke="#202e2f" strokeWidth="2"/>
              <path d="M27 -13L32 -13L33 18L27 18Z" fill="#e0b54f" stroke="#59472d" strokeWidth="2"/>
              <path d="M25 -12L47 -12M28 15L53 15" stroke="#343f3d" strokeWidth="4"/>
              <g className="mf-forklift-pallet">
                <path d="M35 -15L58 -15L58 -2L35 -2Z" fill="#b67b43" stroke="#65472f" strokeWidth="2"/>
                <path d="M38 -14V-3M45 -14V-3M52 -14V-3" stroke="#e0b17a" strokeWidth="1.5"/>
                <path d="M34 -18L60 -18" stroke="#6b4b30" strokeWidth="3"/>
              </g>
              <g fill="#151d1e" stroke="#a6a59a" strokeWidth="2">
                <ellipse cx="-22" cy="17" rx="8" ry="6"/><ellipse cx="11" cy="17" rx="8" ry="6"/>
              </g>
              <circle cx="-22" cy="17" r="2.5" fill="#c4b99a"/><circle cx="11" cy="17" r="2.5" fill="#c4b99a"/>
              <path d="M-30 -4L-20 -8" stroke="#fff0ae" strokeWidth="3"/>
            </g>
            <g className="mf-port-forklift mf-port-forklift-two" transform="translate(1585 2830)">
              <ellipse cx="0" cy="18" rx="38" ry="8" fill="#071619" opacity=".3"/>
              <path d="M-29 -1L-8 -9L14 -3L10 14L-26 14Z" fill="#3f8790" stroke="#274a50" strokeWidth="3"/>
              <path d="M-19 -6L-5 -14L10 -9L16 -2L-10 2Z" fill="#4c9aa1" stroke="#274a50" strokeWidth="2"/>
              <path d="M-4 -13L8 -17L16 -12L4 -8Z" fill="#9dcbd0" stroke="#45636a" strokeWidth="2"/>
              <path d="M17 -12L22 -12L23 16L17 16Z" fill="#394849" stroke="#202e2f" strokeWidth="2"/>
              <path d="M22 -12L27 -12L28 16L22 16Z" fill="#d7ae53" stroke="#59472d" strokeWidth="2"/>
              <path d="M20 -10L42 -10M23 13L46 13" stroke="#343f3d" strokeWidth="4"/>
              <g className="mf-forklift-pallet">
                <path d="M29 -22L48 -22L48 -11L29 -11Z" fill="#c28c50" stroke="#65472f" strokeWidth="2"/>
                <path d="M33 -21V-12M40 -21V-12M45 -21V-12" stroke="#edc28a" strokeWidth="1.5"/>
              </g>
              <g fill="#151d1e" stroke="#a6a59a" strokeWidth="2"><ellipse cx="-18" cy="14" rx="7" ry="5.5"/><ellipse cx="9" cy="14" rx="7" ry="5.5"/></g>
            </g>
            <g className="mf-port-pallet-stack">
              <path d="M1300 2898L1340 2886L1372 2897L1332 2910Z" fill="#b9864c" stroke="#644a32" strokeWidth="2"/>
              <path d="M1300 2898L1332 2910V2920L1300 2908Z" fill="#805c38"/>
              <path d="M1332 2910L1372 2897V2907L1332 2920Z" fill="#9b7041"/>
              <path d="M1307 2897L1340 2908M1318 2894L1351 2904" stroke="#e1b77d" strokeWidth="2"/>
              <path d="M1320 2878L1358 2867L1388 2878L1350 2890Z" fill="#d0a15c" stroke="#725334" strokeWidth="2"/>
              <path d="M1320 2878L1350 2890V2901L1320 2889Z" fill="#916b3e"/>
              <path d="M1350 2890L1388 2878V2889L1350 2901Z" fill="#ad8049"/>
            </g>
            <g className="mf-port-truck mf-port-truck-one" transform="translate(1510 2790)">
              <ellipse cx="0" cy="27" rx="49" ry="10" fill="#081619" opacity=".32"/>
              <path d="M-42 0L12 -15L42 -4L-12 13Z" fill="#b84f3e" stroke="#472f2b" strokeWidth="3"/>
              <path d="M-42 0L-12 13V33L-42 20Z" fill="#853e34" stroke="#472f2b" strokeWidth="3"/>
              <path d="M-12 13L42 -4V16L-12 33Z" fill="#a64739" stroke="#472f2b" strokeWidth="3"/>
              <path d="M-4 -16L16 -23L36 -15L16 -8Z" fill="#d4a14e" stroke="#5c482c" strokeWidth="3"/>
              <path d="M-4 -16L16 -8V10L-4 3Z" fill="#b9813d" stroke="#5c482c" strokeWidth="3"/>
              <path d="M16 -8L36 -15V3L16 10Z" fill="#d39b48" stroke="#5c482c" strokeWidth="3"/>
              <path d="M1 -14L14 -18L29 -13L16 -9Z" fill="#8fc0c8"/>
              <g className="mf-truck-wheels"><ellipse cx="-28" cy="22" rx="8" ry="6" fill="#11191b" stroke="#9aa19a" strokeWidth="2"/><ellipse cx="23" cy="8" rx="8" ry="6" fill="#11191b" stroke="#9aa19a" strokeWidth="2"/></g>
              <path d="M-40 5L-16 16M-10 19L35 5" stroke="#e9a18a" strokeWidth="2" opacity=".7"/>
            </g>
            <g className="mf-port-truck mf-port-truck-two" transform="translate(1650 2760)">
              <ellipse cx="0" cy="25" rx="43" ry="9" fill="#081619" opacity=".3"/>
              <path d="M-37 0L9 -13L37 -3L-9 10Z" fill="#3e8290" stroke="#28464d" strokeWidth="3"/>
              <path d="M-37 0L-9 10V29L-37 18Z" fill="#2d6570" stroke="#28464d" strokeWidth="3"/>
              <path d="M-9 10L37 -3V16L-9 29Z" fill="#367580" stroke="#28464d" strokeWidth="3"/>
              <path d="M7 -13L22 -18L36 -12L21 -7Z" fill="#d2a34e" stroke="#5c482c" strokeWidth="3"/>
              <path d="M7 -13L21 -7V8L7 3Z" fill="#a77a3d" stroke="#5c482c" strokeWidth="3"/>
              <path d="M21 -7L36 -12V3L21 8Z" fill="#c28e43" stroke="#5c482c" strokeWidth="3"/>
              <path d="M10 -12L20 -15L31 -11L21 -8Z" fill="#a7d0d4"/>
              <g className="mf-truck-wheels"><ellipse cx="-25" cy="20" rx="7" ry="5.5" fill="#11191b" stroke="#9aa19a" strokeWidth="2"/><ellipse cx="22" cy="5" rx="7" ry="5.5" fill="#11191b" stroke="#9aa19a" strokeWidth="2"/></g>
            </g>
            
            {/* MF TANKER FLEET · TEN / SPYROS K reference vessel */}
            <g id="mf-ten-tanker-master" className="mf-ten-tanker-master" transform="translate(2075 3070) rotate(-4)">
              <path className="mf-vessel-wake mf-ten-tanker-wake" d="M-250 43Q-320 62 -354 42M-230 55Q-292 83 -338 68M240 34Q310 56 352 31M230 48Q292 75 337 59" fill="none" stroke="#d9eee5" strokeWidth="5" strokeLinecap="round" opacity=".58"/>
              <ellipse cx="0" cy="67" rx="252" ry="25" fill="#061b24" opacity=".42"/>
              {/* red lower hull and black upper belt */}
              <path d="M-250 -12Q-263 2 -249 24L-218 53Q-188 69 -135 71H172Q220 66 244 38L258 8L242 -12Z" fill="#812f2c" stroke="#171e22" strokeWidth="7"/>
              <path d="M-250 -12L-225 -31L224 -31L258 8L244 23Q213 40 170 41H-174Q-222 35 -250 -12Z" fill="#101a20" stroke="#080f13" strokeWidth="6"/>
              <path d="M-247 -10Q-220 15 -174 19H171Q217 17 251 -4L244 22Q211 43 171 43H-174Q-218 37 -250 8Z" fill="#9b3b35" opacity=".9"/>
              <path d="M-238 -18L-220 -27H221L247 -7" fill="none" stroke="#d8d6c9" strokeWidth="4"/>
              {/* broad grey cargo deck */}
              <path d="M-220 -28L-188 -53L191 -53L231 -27L207 -5H-198Z" fill="#747e80" stroke="#303b40" strokeWidth="5"/>
              <path d="M-205 -29L-183 -47L187 -47L216 -27L198 -12H-190Z" fill="#9aa1a0" stroke="#596466" strokeWidth="2"/>
              <path d="M-190 -43L190 -43M-184 -35L199 -35M-178 -27L205 -27" stroke="#596569" strokeWidth="2" opacity=".8"/>
              {/* deck plating seams and cargo pipe runs */}
              <g fill="none" stroke="#d0d0c4" strokeWidth="2" opacity=".82">
                <path d="M-180 -44V-16M-145 -45V-13M-110 -45V-12M-75 -45V-12M-40 -45V-12M-5 -45V-12M30 -45V-12M65 -45V-12M100 -45V-12M135 -45V-12M170 -44V-17"/>
                <path d="M-190 -20H195M-175 -12H180M-150 -48H150"/>
              </g>
              <g fill="none" stroke="#343f42" strokeWidth="4">
                <path d="M-184 -39V-3H-160V-17H-135V-4H-112V-17H-86V-4H-62V-17H-37V-4H-12V-17H13V-4H38V-17H63V-4H88V-17H113V-4H138V-17H163V-4H188"/>
                <path d="M-180 -48V-56H178V-48"/>
              </g>
              {/* tanker loading arms and manifolds */}
              <g stroke="#d8ddd5" strokeWidth="4" fill="#b9c1bc">
                <path d="M-85 -45V-77H-72V-45M-89 -77H-68L-63 -69H-94Z"/>
                <path d="M-79 -77V-93L-65 -101L-59 -96L-72 -87V-77"/>
                <path d="M54 -45V-75H68V-45M49 -75H73L78 -67H44Z"/>
                <path d="M61 -75V-91L76 -99L82 -94L68 -85V-75"/>
                <path d="M-15 -44V-60H-2V-44M-20 -60H4" />
              </g>
              <g fill="#4a5557" stroke="#242f32" strokeWidth="2">
                <rect x="-102" y="-25" width="17" height="10" rx="2"/><rect x="-7" y="-25" width="17" height="10" rx="2"/><rect x="88" y="-25" width="17" height="10" rx="2"/>
                <circle cx="-132" cy="-32" r="5"/><circle cx="128" cy="-32" r="5"/>
              </g>
              {/* mooring bollards, rails, safety markings */}
              <g stroke="#252f31" strokeWidth="3" fill="none">
                <path d="M-205 -30L-214 -42M-180 -44L-180 -55M-145 -45L-145 -55M-110 -45L-110 -55M-75 -45L-75 -55M-40 -45L-40 -55M-5 -45L-5 -55M30 -45L30 -55M65 -45L65 -55M100 -45L100 -55M135 -45L135 -55M170 -43L170 -55M210 -25L220 -39"/>
                <path d="M-214 -55H-180M-180 -55H-145M-145 -55H-110M-110 -55H-75M-75 -55H-40M-40 -55H-5M-5 -55H30M30 -55H65M65 -55H100M100 -55H135M135 -55H170M170 -55H208"/>
              </g>
              <g fill="#d9b85e" stroke="#4b4534" strokeWidth="2">
                <rect x="-200" y="-36" width="8" height="7" rx="1"/><rect x="-154" y="-48" width="8" height="7" rx="1"/><rect x="-20" y="-48" width="8" height="7" rx="1"/><rect x="116" y="-48" width="8" height="7" rx="1"/><rect x="203" y="-33" width="8" height="7" rx="1"/>
              </g>
              {/* helipad */}
              <ellipse cx="-150" cy="-31" rx="27" ry="11" fill="#657174" stroke="#e4d7a8" strokeWidth="2"/>
              <text x="-150" y="-27" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#f3e7b9">H</text>
              {/* stern accommodation block, bridge and funnel */}
              <path d="M145 -48V-88L164 -108H220L238 -88V-26H190V-42Z" fill="#e2e1d5" stroke="#5c6664" strokeWidth="4"/>
              <path d="M158 -88L174 -103H215L228 -88Z" fill="#f1eee1" stroke="#727b76" strokeWidth="2"/>
              <path d="M169 -98H215V-91H169Z" fill="#a9c5c7"/>
              <path d="M174 -89V-48M194 -89V-48M214 -89V-48" stroke="#6b7775" strokeWidth="2"/>
              <g fill="#8bbbc4" stroke="#566a6c" strokeWidth="2">
                <rect x="164" y="-82" width="9" height="8"/><rect x="181" y="-82" width="9" height="8"/><rect x="198" y="-82" width="9" height="8"/><rect x="215" y="-82" width="9" height="8"/>
                <rect x="164" y="-65" width="9" height="8"/><rect x="181" y="-65" width="9" height="8"/><rect x="198" y="-65" width="9" height="8"/><rect x="215" y="-65" width="9" height="8"/>
              </g>
              <path d="M185 -108V-130H219V-108Z" fill="#eee9d9" stroke="#5b6561" strokeWidth="3"/>
              <path d="M189 -130V-150H215V-130Z" fill="#e6e3d6" stroke="#5b6561" strokeWidth="3"/>
              <path d="M185 -150H219" stroke="#27343a" strokeWidth="5"/>
              <path d="M191 -150V-160H213V-150Z" fill="#18252b"/>
              <path d="M201 -160V-174M194 -171H208" stroke="#d7d9cf" strokeWidth="3"/>
              <path d="M220 -103L230 -116L240 -103" fill="none" stroke="#626e6b" strokeWidth="3"/>
              <path d="M229 -117V-137M223 -132H235" stroke="#66736e" strokeWidth="3"/>
              {/* TEN marked funnel */}
              <path d="M158 -111L166 -139H202L211 -111Z" fill="#e9e5d6" stroke="#545f5e" strokeWidth="3"/>
              <path d="M162 -132H207V-126H162Z" fill="#17334b"/>
              <path d="M165 -120H208" stroke="#d8ad4c" strokeWidth="4"/>
              <text x="184" y="-116" textAnchor="middle" fontSize="20" fontWeight="900" fill="#b33b32">T</text>
              <path d="M165 -139L171 -148H198L204 -139Z" fill="#18252b" stroke="#5a6260" strokeWidth="2"/>
              {/* lifeboats, stern deck winches and navigation mast */}
              <g fill="#d94b37" stroke="#6e342e" strokeWidth="2">
                <path d="M143 -83Q154 -96 168 -84L166 -73H146Z"/><path d="M220 -76Q232 -89 243 -76L241 -66H222Z"/>
              </g>
              <g fill="#48575a" stroke="#202d31" strokeWidth="2">
                <circle cx="152" cy="-14" r="8"/><circle cx="178" cy="-12" r="8"/><rect x="145" y="-23" width="41" height="7" rx="2"/>
              </g>
              <path d="M236 -42V-90M231 -84H242M236 -90L244 -98" stroke="#d8ded5" strokeWidth="3"/>
              <path d="M236 -98L248 -91L236 -84Z" fill="#d94d3d"/>
              {/* hull name and TEN branding */}
              <text x="-175" y="12" fontSize="15" fontWeight="bold" fill="#eee9d9" letterSpacing="2">SPYROS K</text>
              <text x="10" y="9" fontSize="27" textAnchor="middle" fontWeight="bold" fill="#f1eee4" letterSpacing="8">TEN</text>
              <path d="M-245 4L-225 4L-217 10L-240 10Z" fill="#d6d2c2" opacity=".8"/>
              {/* bow anchor */}
              <path d="M-235 -5V19M-247 7H-223M-247 7Q-244 22 -235 22Q-226 22 -223 7" fill="none" stroke="#242c30" strokeWidth="5"/>
              {/* propeller and rudder at stern */}
              <path d="M244 25L263 52L253 59L235 31Z" fill="#5b302c" stroke="#20292c" strokeWidth="3"/>
              <circle cx="264" cy="56" r="7" fill="#c6a65b" stroke="#51472e" strokeWidth="2"/>
              <g transform="translate(268 59)" fill="#bda45c" stroke="#51452e" strokeWidth="2">
                <path d="M0 0Q-25 -22 -12 -30Q2 -23 4 -4Z"/><path d="M0 0Q24 -22 14 -30Q0 -22 -4 -4Z"/><path d="M0 0Q24 22 14 30Q0 22 -4 4Z"/><path d="M0 0Q-24 22 -14 30Q0 22 4 4Z"/>
                <circle r="5" fill="#d4bd78"/>
              </g>
              <path d="M-250 8Q-278 17 -269 34" fill="none" stroke="#e6eee6" strokeWidth="4" opacity=".65"/>
            </g>
            {/* two smaller sister tankers, independently scaled and positioned in navigable water */}
            <use href="#mf-ten-tanker-master" transform="translate(1450 3195) rotate(7) scale(.72) translate(-2075 -3070)" opacity=".98"/>
            <use href="#mf-ten-tanker-master" transform="translate(1910 3260) rotate(-9) scale(.62) translate(-2075 -3070)" opacity=".96"/>
<g className="mf-harbor-yacht" transform="rotate(7 1315 3090)">
              <path className="mf-vessel-wake mf-yacht-wake" d="M1205 3114q-58 20 -108 5M1408 3110q48 14 92 -8" fill="none" stroke="#d9eee5" strokeWidth="4" strokeLinecap="round" opacity=".45"/>
              <ellipse cx="1315" cy="3125" rx="132" ry="13" fill="#061c26" opacity=".35"/>
              <path d="M1198 3077L1430 3077L1395 3114Q1368 3134 1290 3134Q1230 3128 1210 3107Z" fill="#f0e9d6" stroke="#283d43" strokeWidth="6"/>
              <path d="M1212 3080H1415L1388 3103H1225Z" fill="#1d586a" stroke="#a9d5d6" strokeWidth="3"/>
              <path d="M1265 3077V3048H1360V3078Z" fill="#e6e5d9" stroke="#34494d" strokeWidth="4"/>
              <path d="M1276 3054H1348V3071H1276Z" fill="#79b6c5" stroke="#385c68" strokeWidth="2"/>
              <path d="M1288 3048V3038H1337V3048" fill="#f1ead8" stroke="#3d5051" strokeWidth="3"/>
              <path d="M1220 3090H1397" stroke="#f7ffff" strokeWidth="3" opacity=".8"/>
              <g fill="#f7e7bb"><circle cx="1245" cy="3082" r="3"/><circle cx="1380" cy="3082" r="3"/></g>
            </g>
            <g className="mf-harbor-speedboat" transform="rotate(-8 1120 3150)">
              <path className="mf-vessel-wake mf-speedboat-wake" d="M1058 3160q-42 18 -80 6M1180 3158q35 12 70 -5" fill="none" stroke="#e0f2e9" strokeWidth="4" strokeLinecap="round" opacity=".5"/>
              <ellipse cx="1120" cy="3171" rx="76" ry="9" fill="#061c26" opacity=".32"/>
              <path d="M1050 3136H1195L1175 3162Q1130 3178 1070 3162Z" fill="#e8e5d8" stroke="#253d43" strokeWidth="5"/>
              <path d="M1080 3137L1094 3122H1152L1170 3137Z" fill="#d64f3d" stroke="#6d3b34" strokeWidth="3"/>
              <path d="M1098 3125H1147L1157 3136H1088Z" fill="#80c3d0" stroke="#3e6975" strokeWidth="2"/>
              <path d="M1070 3144H1182" stroke="#fff" strokeWidth="3" opacity=".7"/>
            </g>
            <g className="mf-harbor-speedboat mf-harbor-speedboat-two" transform="rotate(5 1770 3155)">
              <path className="mf-vessel-wake mf-speedboat-wake-two" d="M1714 3170q-38 15 -72 2M1820 3165q34 10 62 -8" fill="none" stroke="#e0f2e9" strokeWidth="4" strokeLinecap="round" opacity=".48"/>
              <ellipse cx="1770" cy="3176" rx="68" ry="8" fill="#061c26" opacity=".32"/>
              <path d="M1708 3144H1832L1810 3168Q1770 3180 1728 3168Z" fill="#dce7e4" stroke="#273d43" strokeWidth="5"/>
              <path d="M1736 3144L1750 3130H1790L1806 3144Z" fill="#d9a64d" stroke="#70532c" strokeWidth="3"/>
              <path d="M1752 3132H1787L1797 3143H1744Z" fill="#7dbbc9" stroke="#3e6975" strokeWidth="2"/>
            </g>

            {/* MF GRAPHICS STAGE 21 · fuel depot, yard crane and night-shift safety lighting */}
            <g className="mf-port-stage21" pointerEvents="none">
              <g className="mf-port-yard-crane mf-port-yard-crane-one" transform="translate(1980 2790)">
                <ellipse cx="0" cy="34" rx="66" ry="11" fill="#071619" opacity=".28"/>
                <path d="M-48 22L-37 -8L-22 -8L-13 22Z" fill="#b78b3e" stroke="#58472d" strokeWidth="4"/>
                <path d="M-32 -8L-24 -55L-14 -55L-4 -8Z" fill="#d6aa4f" stroke="#59482d" strokeWidth="4"/>
                <path d="M-24 -51L50 -72L54 -64L-17 -42Z" fill="#d7ad54" stroke="#59482d" strokeWidth="4"/>
                <path d="M-18 -42L-18 -28M45 -67L45 -25" stroke="#394849" strokeWidth="3"/>
                <path d="M38 -25H52L48 -16H42Z" fill="#4b5551" stroke="#273534" strokeWidth="2"/>
                <path d="M45 -16V-1" stroke="#263638" strokeWidth="3"/>
                <path d="M38 -1Q45 8 52 -1" fill="none" stroke="#d9b65c" strokeWidth="4"/>
                <path d="M-36 -5L-20 -5M-31 -18L-17 -18" stroke="#fff0ae" strokeWidth="3"/>
                <circle cx="-30" cy="25" r="5" fill="#202b2b"/><circle cx="-30" cy="25" r="2" fill="#9da7a0"/>
              </g>
              <g className="mf-port-fuel-depot">
                <ellipse cx="2150" cy="2860" rx="115" ry="17" fill="#071619" opacity=".3"/>
                <path d="M2045 2830L2045 2798Q2045 2783 2060 2783H2120Q2135 2783 2135 2798V2830Z" fill="#71868a" stroke="#34494b" strokeWidth="4"/>
                <ellipse cx="2090" cy="2798" rx="45" ry="15" fill="#b8c4b9" stroke="#52666a" strokeWidth="3"/>
                <path d="M2045 2811H2135M2055 2788V2827M2125 2788V2827" stroke="#d6dfd1" strokeWidth="2" opacity=".8"/>
                <path d="M2064 2830V2845M2116 2830V2845" stroke="#3c4b49" strokeWidth="6"/>
                <path d="M2148 2843V2808Q2148 2794 2162 2794H2220Q2234 2794 2234 2808V2843Z" fill="#8a9b98" stroke="#354b4d" strokeWidth="4"/>
                <ellipse cx="2191" cy="2808" rx="43" ry="14" fill="#c0c8ba" stroke="#53666a" strokeWidth="3"/>
                <path d="M2148 2820H2234M2158 2799V2840M2224 2799V2840" stroke="#e1e4d5" strokeWidth="2" opacity=".75"/>
                <path d="M2170 2794V2778H2197V2794M2184 2778V2765" fill="none" stroke="#526468" strokeWidth="4"/>
                <path d="M2135 2820H2148M2234 2822L2252 2822L2252 2832" fill="none" stroke="#d0b66e" strokeWidth="4"/>
                <path d="M2252 2832L2268 2832" stroke="#52696a" strokeWidth="5"/>
                <rect x="2075" y="2800" width="25" height="9" rx="3" fill="#d7b45f" opacity=".9"/>
                <rect x="2178" y="2810" width="25" height="9" rx="3" fill="#d7b45f" opacity=".9"/>
              </g>
              <g className="mf-port-tanker mf-port-tanker-one" transform="translate(2260 2890)">
                <ellipse cx="0" cy="24" rx="75" ry="11" fill="#071619" opacity=".3"/>
                <path d="M-63 -3L-15 -17L5 -9L5 19L-63 19Z" fill="#b8b9a9" stroke="#485552" strokeWidth="3"/>
                <path d="M-15 -17L8 -24L34 -15L34 13L5 19L5 -9Z" fill="#e0dfcb" stroke="#485552" strokeWidth="3"/>
                <path d="M-52 -1L-17 -12L-17 8L-52 17Z" fill="#8bb9c0" stroke="#425d61" strokeWidth="2"/>
                <path d="M-14 -14L5 -20L5 -3L-14 2Z" fill="#82b6c0"/>
                <path d="M34 -15L55 -10L66 1L66 17L34 13Z" fill="#3e777c" stroke="#29474a" strokeWidth="3"/>
                <path d="M41 -11L55 -7L61 1H41Z" fill="#9bc8c9"/>
                <path d="M-8 -18Q12 -38 42 -22L49 -14L49 8Q16 23 -8 8Z" fill="#d4d7c8" stroke="#566664" strokeWidth="3"/>
                <path d="M-3 -17Q16 -31 39 -19" fill="none" stroke="#f5f1dc" strokeWidth="3"/>
                <path d="M-5 -4H46M-4 4H47" stroke="#a6b0a4" strokeWidth="2"/>
                <g fill="#182223" stroke="#9aa39b" strokeWidth="2"><ellipse cx="-38" cy="20" rx="10" ry="7"/><ellipse cx="18" cy="17" rx="9" ry="7"/><ellipse cx="52" cy="17" rx="9" ry="7"/></g>
                <circle cx="63" cy="5" r="3" fill="#fff0a7"/>
                <rect x="-58" y="-8" width="5" height="4" rx="1" fill="#e9d18a"/>
              </g>
              <g className="mf-port-safety-lights">
                <path d="M2028 2777V2747M2028 2747L2040 2738" stroke="#465553" strokeWidth="4"/>
                <path d="M2012 2747H2044" stroke="#d7dfd0" strokeWidth="3"/>
                <circle className="mf-port-beacon mf-port-beacon-amber" cx="2028" cy="2738" r="6" fill="#ffbd43"/>
                <path d="M2240 2777V2748M2240 2748L2252 2739" stroke="#465553" strokeWidth="4"/>
                <circle className="mf-port-beacon mf-port-beacon-red" cx="2240" cy="2739" r="6" fill="#fa5b50"/>
                <g className="mf-port-floodlights">
                  <path d="M1938 2820V2745M1920 2745H1956" stroke="#465553" strokeWidth="5"/>
                  <path d="M1920 2745L1914 2735H1932L1938 2745Z" fill="#d9d9bd" stroke="#59635a" strokeWidth="2"/>
                  <circle cx="1923" cy="2742" r="4" fill="#fff0b1"/>
                  <path d="M2310 2860V2770M2294 2770H2326" stroke="#465553" strokeWidth="5"/>
                  <path d="M2294 2770L2288 2760H2306L2312 2770Z" fill="#d9d9bd" stroke="#59635a" strokeWidth="2"/>
                  <circle cx="2298" cy="2767" r="4" fill="#fff0b1"/>
                </g>
                <g className="mf-port-light-spill">
                  <path d="M1923 2747L1875 2835H1990Z" fill="#ffe6a0" opacity=".08"/>
                  <path d="M2298 2772L2248 2870H2360Z" fill="#ffe6a0" opacity=".08"/>
                  <ellipse cx="2090" cy="2850" rx="105" ry="35" fill="#ffe6a0" opacity=".07"/>
                </g>
              </g>
            </g>

            {/* MF GRAPHICS STAGE 22 · container handling gantry, conveyor and cargo transfer details */}
            <g className="mf-port-stage22" pointerEvents="none">
              <g className="mf-port-mobile-gantry" transform="translate(1870 2860)">
                <ellipse cx="0" cy="65" rx="62" ry="10" fill="#071619" opacity=".28"/>
                <path d="M-48 58L-38 -20L-22 -20L-13 58Z" fill="#d0a347" stroke="#57472d" strokeWidth="4"/>
                <path d="M18 58L27 -20L43 -20L52 58Z" fill="#bd913e" stroke="#57472d" strokeWidth="4"/>
                <path d="M-42 -20L-30 -47L36 -47L47 -20Z" fill="#dcb353" stroke="#5c4a2e" strokeWidth="4"/>
                <path d="M-30 -47L-12 -61L35 -61L36 -47Z" fill="#e4c36e" stroke="#6a552f" strokeWidth="3"/>
                <path d="M-23 -37L-13 -50M-8 -37L2 -50M7 -37L17 -50M22 -37L32 -50" stroke="#6d5a35" strokeWidth="3"/>
                <path d="M-4 -47V-12" stroke="#344548" strokeWidth="3"/>
                <g className="mf-port-gantry-spreader">
                  <path d="M-42 -12H34L28 -2H-36Z" fill="#394c4c" stroke="#1f3031" strokeWidth="3"/>
                  <path d="M-33 -2V6M25 -2V6" stroke="#283b3c" strokeWidth="3"/>
                  <path d="M-35 6H27" stroke="#e1b957" strokeWidth="4"/>
                  <path d="M-31 6V14M23 6V14" stroke="#344548" strokeWidth="3"/>
                  <g className="mf-port-gantry-cargo">
                    <path d="M-32 14H24V42H-32Z" fill="#397d83" stroke="#25494d" strokeWidth="3"/>
                    <path d="M-24 16V40M-13 16V40M-2 16V40M9 16V40M19 16V40" stroke="#8bc0bd" strokeWidth="2"/>
                    <path d="M-32 14H24" stroke="#d5b45f" strokeWidth="3"/>
                  </g>
                </g>
                <g fill="#1b2526" stroke="#a3aaa0" strokeWidth="2">
                  <circle cx="-31" cy="59" r="8"/><circle cx="35" cy="59" r="8"/>
                </g>
                <g fill="#e8d08a"><circle cx="-36" cy="-22" r="3"/><circle cx="43" cy="-22" r="3"/></g>
              </g>
              <g className="mf-port-conveyor">
                <path d="M1625 2938L1778 2894L1794 2907L1640 2954Z" fill="#596966" stroke="#293c3c" strokeWidth="4"/>
                <path d="M1640 2954L1794 2907L1794 2917L1640 2965Z" fill="#374b4a" stroke="#243534" strokeWidth="3"/>
                <path d="M1637 2944L1787 2900" stroke="#c7b36e" strokeWidth="5" strokeDasharray="8 7"/>
                <path d="M1658 2949L1652 2970M1758 2919L1752 2940" stroke="#455451" strokeWidth="5"/>
                <circle cx="1652" cy="2971" r="6" fill="#1d292a" stroke="#9ca69a" strokeWidth="2"/>
                <circle cx="1752" cy="2941" r="6" fill="#1d292a" stroke="#9ca69a" strokeWidth="2"/>
                <path d="M1612 2926L1630 2920L1647 2935L1630 2941Z" fill="#b5a47d" stroke="#514d3d" strokeWidth="3"/>
                <path d="M1612 2926V2940L1630 2954V2941Z" fill="#766d56"/>
                <path d="M1630 2941L1647 2935V2949L1630 2954Z" fill="#95896c"/>
                <g className="mf-port-conveyor-load">
                  <path d="M1680 2924L1702 2918L1716 2926L1694 2933Z" fill="#bf8b4d" stroke="#60472e" strokeWidth="2"/>
                  <path d="M1694 2933L1716 2926V2935L1694 2942Z" fill="#956a3e"/>
                  <path d="M1680 2924L1694 2933V2942L1680 2933Z" fill="#805b36"/>
                  <path d="M1723 2912L1740 2907L1754 2914L1737 2920Z" fill="#b6c0b0" stroke="#586764" strokeWidth="2"/>
                  <path d="M1737 2920L1754 2914V2923L1737 2929Z" fill="#758781"/>
                </g>
              </g>
              <g className="mf-port-cargo-stacks">
                <path d="M1810 2950L1850 2938L1882 2950L1842 2963Z" fill="#c35b45" stroke="#603d35" strokeWidth="3"/>
                <path d="M1810 2950L1842 2963V2980L1810 2967Z" fill="#8d4036"/>
                <path d="M1842 2963L1882 2950V2967L1842 2980Z" fill="#a64c3e"/>
                <path d="M1820 2947L1842 2955L1871 2946" fill="none" stroke="#e6a18a" strokeWidth="2"/>
                <path d="M1860 2927L1900 2915L1932 2927L1892 2940Z" fill="#477f8c" stroke="#2c4d55" strokeWidth="3"/>
                <path d="M1860 2927L1892 2940V2957L1860 2944Z" fill="#315c68"/>
                <path d="M1892 2940L1932 2927V2944L1892 2957Z" fill="#3b6d79"/>
                <path d="M1870 2924V2934M1882 2920V2938M1895 2923V2936M1908 2919V2932" stroke="#9fc6c5" strokeWidth="2"/>
              </g>
              <g className="mf-port-unload-markings">
                <path d="M1788 2948L1810 2942M1794 2961L1817 2955M1900 2982L1942 2969" stroke="#e5d39b" strokeWidth="4" strokeDasharray="7 6" opacity=".8"/>
                <path d="M1794 2867L1805 2864M1930 2898L1941 2895" stroke="#f2d78a" strokeWidth="3"/>
                <g fill="#f2d58b" stroke="#665b3c" strokeWidth="1.5">
                  <circle cx="1800" cy="2870" r="4"/><circle cx="1938" cy="2902" r="4"/>
                </g>
              </g>
            </g>




            {/* MF GRAPHICS STAGE 26 · ship repair yard, maintenance gantry and harbor tug */}
            <g className="mf-port-stage26" pointerEvents="none">
              <g className="mf-port-repair-workshop" transform="translate(1785 2875)">
                <ellipse cx="0" cy="118" rx="98" ry="13" fill="#071619" opacity=".28"/>
                <path d="M-88 22L-48 -5L48 -5L88 22V110H-88Z" fill="#8b9c91" stroke="#3e514b" strokeWidth="4"/>
                <path d="M-88 22L-48 -5L48 -5L88 22" fill="none" stroke="#e0d7b9" strokeWidth="5"/>
                <path d="M-74 30H74V106H-74Z" fill="#536b65" stroke="#354a45" strokeWidth="3"/>
                <path d="M-57 39H-8V106H-57Z" fill="#243a3d" stroke="#c7b58a" strokeWidth="3"/>
                <path d="M8 39H57V106H8Z" fill="#243a3d" stroke="#c7b58a" strokeWidth="3"/>
                <g className="mf-port-repair-shutter">
                  <path d="M-53 42H-12V103H-53Z" fill="#a97d45" stroke="#51432d" strokeWidth="2"/>
                  <path d="M-49 50H-16M-49 60H-16M-49 70H-16M-49 80H-16M-49 90H-16" stroke="#e3c17d" strokeWidth="2"/>
                </g>
                <path d="M12 43H53V102H12Z" fill="#9bb8b2" stroke="#4c625c" strokeWidth="2"/>
                <path d="M32 44V102M13 72H52" stroke="#526e68" strokeWidth="2"/>
                <path d="M-78 109H78" stroke="#e3ca8e" strokeWidth="4"/>
                <path d="M-72 15H-45M48 15H74" stroke="#f3d990" strokeWidth="4"/>
                <g fill="#ffdf91"><circle cx="-68" cy="29" r="4"/><circle cx="68" cy="29" r="4"/></g>
                <rect x="-16" y="0" width="32" height="7" rx="2" fill="#d7c89e" stroke="#5a6658" strokeWidth="2"/>
              </g>
              <g className="mf-port-repair-gantry" transform="translate(1650 2930)">
                <ellipse cx="0" cy="74" rx="78" ry="10" fill="#071619" opacity=".26"/>
                <path d="M-62 68L-52 -16L-35 -16L-28 68Z" fill="#d1a34d" stroke="#5a482d" strokeWidth="4"/>
                <path d="M28 68L35 -16L52 -16L62 68Z" fill="#bd9140" stroke="#5a482d" strokeWidth="4"/>
                <path d="M-58 -16L-42 -35H43L58 -16Z" fill="#e2bb65" stroke="#5a482d" strokeWidth="4"/>
                <path d="M-43 -31L-25 -45H35L47 -31" fill="#f0d58d" stroke="#66532f" strokeWidth="3"/>
                <path d="M-44 -11L-31 -30M-23 -11L-10 -30M-2 -11L11 -30M19 -11L32 -30" stroke="#80663a" strokeWidth="3"/>
                <g className="mf-port-repair-boom">
                  <path d="M0 -37L76 -73L84 -62L7 -25Z" fill="#d7ad58" stroke="#604b2c" strokeWidth="4"/>
                  <path d="M80 -68V-2" stroke="#34494a" strokeWidth="3"/>
                  <g className="mf-port-repair-hook">
                    <path d="M80 -2V24" stroke="#293e40" strokeWidth="3"/>
                    <path d="M70 24H90L86 32H74Z" fill="#e1b858" stroke="#59472d" strokeWidth="2"/>
                    <path d="M80 32Q69 43 80 47Q91 43 80 32" fill="none" stroke="#34494a" strokeWidth="3"/>
                  </g>
                </g>
                <path d="M-50 70H-28M28 70H50" stroke="#3d4e4b" strokeWidth="7"/>
                <g fill="#202b2b" stroke="#a5aaa0" strokeWidth="2"><circle cx="-39" cy="70" r="8"/><circle cx="40" cy="70" r="8"/></g>
                <g fill="#fff0ad"><circle cx="-48" cy="-18" r="4"/><circle cx="49" cy="-18" r="4"/></g>
              </g>
              <g className="mf-port-repair-slipway">
                <path d="M1515 3000L1685 3000L1740 3050L1560 3050Z" fill="#6f8177" stroke="#3c514b" strokeWidth="4"/>
                <path d="M1530 3007L1678 3007L1718 3043L1570 3043Z" fill="#b9a77d" stroke="#756b51" strokeWidth="3"/>
                <path d="M1550 3012L1680 3012M1565 3024L1692 3024M1580 3036L1705 3036" stroke="#e6d5a9" strokeWidth="3" strokeDasharray="8 6"/>
                <path d="M1538 2995V3010M1665 2995V3010M1528 2995H1548M1655 2995H1675" stroke="#4b5e57" strokeWidth="4"/>
              </g>
              <g className="mf-port-tugboat" transform="translate(1610 3140) rotate(-7)">
                <path d="M-75 12Q-50 36 24 34Q65 31 83 8L70 30Q45 51 -27 49Q-64 45 -75 12Z" fill="#071b25" opacity=".32"/>
                <path d="M-80 -5H79L58 28Q35 43 -34 39Q-64 34 -80 -5Z" fill="#273f49" stroke="#10272f" strokeWidth="5"/>
                <path d="M-67 -2H66L51 18H-53Z" fill="#b94f3e" stroke="#6b3d32" strokeWidth="3"/>
                <path d="M-26 -29H28V-4H-26Z" fill="#d8d8c6" stroke="#405650" strokeWidth="3"/>
                <path d="M-18 -24H-3V-8H-18Z" fill="#83b9c0" stroke="#4d6561" strokeWidth="2"/>
                <path d="M5 -24H20V-8H5Z" fill="#83b9c0" stroke="#4d6561" strokeWidth="2"/>
                <path d="M-31 -5V-35H33V-29H-23V-5" fill="#d3ae5d" stroke="#5c4a2c" strokeWidth="3"/>
                <path d="M0 -35V-50M-8 -50H8" stroke="#3e5553" strokeWidth="3"/>
                <path d="M-58 -7H-42M43 -7H59" stroke="#f1d48c" strokeWidth="3"/>
                <g className="mf-port-tug-exhaust">
                  <path d="M8 -51Q-1 -64 9 -73M17 -51Q8 -64 18 -76" fill="none" stroke="#c5d9d2" strokeWidth="3" opacity=".6"/>
                </g>
                <path className="mf-port-tug-wake" d="M-65 35Q-105 48 -125 32M48 35Q94 48 118 27" fill="none" stroke="#d8eeee" strokeWidth="4" opacity=".55"/>
                <g fill="#ffdfa0"><circle cx="-67" cy="-8" r="3"/><circle cx="65" cy="-8" r="3"/></g>
              </g>
              <g className="mf-port-repair-safety">
                <path d="M1715 2968V2940M1704 2940H1726" stroke="#4d6059" strokeWidth="4"/>
                <circle className="mf-port-repair-beacon" cx="1715" cy="2939" r="5" fill="#ffbd43"/>
                <path d="M1740 3000H1800M1740 3008H1800" stroke="#e4cf94" strokeWidth="3" strokeDasharray="7 6"/>
              </g>
            </g>

            {/* MF GRAPHICS STAGE 25 · refrigerated cargo depot, bulk storage tanks and ship service quay */}
            <g className="mf-port-stage25" pointerEvents="none">
              <g className="mf-port-cold-store" transform="translate(1390 3025)">
                <ellipse cx="0" cy="83" rx="86" ry="11" fill="#071619" opacity=".27"/>
                <path d="M-78 10L-45 -10L65 -10L82 10V78H-78Z" fill="#9baea8" stroke="#405652" strokeWidth="4"/>
                <path d="M-78 10L-45 -10L65 -10L82 10" fill="none" stroke="#e0e4d1" strokeWidth="5"/>
                <path d="M-66 17H69V70H-66Z" fill="#6b827d" stroke="#405652" strokeWidth="3"/>
                <path d="M-56 25H-7V70H-56Z" fill="#293f42" stroke="#d0c6a4" strokeWidth="3"/>
                <path d="M8 25H58V70H8Z" fill="#293f42" stroke="#d0c6a4" strokeWidth="3"/>
                <g className="mf-port-cold-door mf-port-cold-door-one">
                  <path d="M-53 28H-10V68H-53Z" fill="#b7c9c1" stroke="#516762" strokeWidth="2"/>
                  <path d="M-48 32V64M-39 32V64M-30 32V64M-21 32V64" stroke="#718d86" strokeWidth="2"/>
                </g>
                <g className="mf-port-cold-door mf-port-cold-door-two">
                  <path d="M11 28H55V68H11Z" fill="#b7c9c1" stroke="#516762" strokeWidth="2"/>
                  <path d="M16 32V64M26 32V64M36 32V64M46 32V64" stroke="#718d86" strokeWidth="2"/>
                </g>
                <path d="M-67 4H68" stroke="#f0d58f" strokeWidth="3"/>
                <g fill="#e7f1e4"><circle cx="-60" cy="16" r="4"/><circle cx="64" cy="16" r="4"/></g>
                <g className="mf-port-cold-vapor">
                  <path d="M-64 -5Q-75 -19 -64 -31M-52 -7Q-63 -22 -52 -35M68 -5Q79 -19 68 -31" fill="none" stroke="#c9e7df" strokeWidth="4" opacity=".8"/>
                </g>
                <rect x="-18" y="-2" width="36" height="9" rx="3" fill="#d5e5dc" stroke="#526b65" strokeWidth="2"/>
              </g>
              <g className="mf-port-bulk-tanks">
                <g className="mf-port-bulk-tank mf-port-bulk-tank-one" transform="translate(1530 3050)">
                  <ellipse cx="0" cy="30" rx="29" ry="8" fill="#071619" opacity=".28"/>
                  <path d="M-25 -8V28Q0 43 25 28V-8Z" fill="#b9c2b1" stroke="#53645c" strokeWidth="3"/>
                  <ellipse cx="0" cy="-8" rx="25" ry="9" fill="#dce0cb" stroke="#53645c" strokeWidth="3"/>
                  <path d="M-18 -8V25M0 -15V32M18 -8V25" stroke="#82948a" strokeWidth="2"/>
                  <path d="M-28 1H28" stroke="#d5b76d" strokeWidth="4"/>
                  <path d="M-7 -18V-28H7V-18" fill="#75857b" stroke="#4b5d55" strokeWidth="2"/>
                </g>
                <g className="mf-port-bulk-tank mf-port-bulk-tank-two" transform="translate(1595 3060)">
                  <ellipse cx="0" cy="26" rx="25" ry="7" fill="#071619" opacity=".25"/>
                  <path d="M-22 -7V23Q0 36 22 23V-7Z" fill="#d0b06c" stroke="#675334" strokeWidth="3"/>
                  <ellipse cx="0" cy="-7" rx="22" ry="8" fill="#e5ca87" stroke="#675334" strokeWidth="3"/>
                  <path d="M-15 -7V22M0 -14V28M15 -7V22" stroke="#a4864e" strokeWidth="2"/>
                  <path d="M-24 3H24" stroke="#f0dda5" strokeWidth="3"/>
                  <path d="M-6 -15V-24H6V-15" fill="#8a7449" stroke="#675334" strokeWidth="2"/>
                </g>
                <path d="M1503 3081H1622M1508 3087H1628" stroke="#4d605b" strokeWidth="4"/>
                <path d="M1508 3081V3092M1538 3081V3092M1568 3081V3092M1598 3081V3092" stroke="#9b9a7e" strokeWidth="3"/>
              </g>
              <g className="mf-port-ship-service" transform="translate(1920 3025)">
                <ellipse cx="0" cy="58" rx="65" ry="10" fill="#071619" opacity=".28"/>
                <path d="M-48 25H48L36 48H-32Z" fill="#3e747a" stroke="#29494b" strokeWidth="3"/>
                <path d="M-18 2H22V26H-18Z" fill="#d1d5c2" stroke="#52645d" strokeWidth="3"/>
                <path d="M-11 7H-1V18H-11Z" fill="#83b7bd" stroke="#4b6260" strokeWidth="2"/>
                <path d="M6 7H16V18H6Z" fill="#83b7bd" stroke="#4b6260" strokeWidth="2"/>
                <path d="M-27 25V8H-20V25M26 25V8H33V25" fill="#b88f4e" stroke="#604b30" strokeWidth="2"/>
                <path d="M-12 2V-17H27V-12H-7V2" fill="none" stroke="#d5b15d" strokeWidth="5"/>
                <path d="M24 -14V-28M18 -28H30" stroke="#3f5553" strokeWidth="3"/>
                <g className="mf-port-service-hose">
                  <path d="M-30 20Q-48 34 -39 47Q-31 56 -17 47" fill="none" stroke="#d8bd79" strokeWidth="4"/>
                  <path d="M-18 46L-12 51" stroke="#526a66" strokeWidth="5"/>
                </g>
                <path d="M-43 31H-34M32 31H42" stroke="#f2d78d" strokeWidth="3"/>
                <g fill="#ffdf91"><circle cx="-39" cy="25" r="3"/><circle cx="39" cy="25" r="3"/></g>
              </g>
              <g className="mf-port-shore-power" transform="translate(1810 3060)">
                <path d="M-16 22V-18H16V22Z" fill="#536b66" stroke="#2f4643" strokeWidth="3"/>
                <path d="M-10 -11H10V7H-10Z" fill="#9fc4bd" stroke="#405d59" strokeWidth="2"/>
                <path d="M-5 -6V2M5 -6V2" stroke="#4d7774" strokeWidth="2"/>
                <path d="M0 -18V-31M-9 -31H9" stroke="#425954" strokeWidth="4"/>
                <circle className="mf-port-power-indicator" cx="0" cy="-31" r="5" fill="#8de0b1"/>
                <path d="M16 10Q38 13 39 31" fill="none" stroke="#343f3d" strokeWidth="4"/>
                <path d="M33 31H45" stroke="#d8bd79" strokeWidth="4"/>
              </g>
              <g className="mf-port-stage25-markings">
                <path d="M1300 3120H1470M1490 3110H1640M1765 3105H1850" stroke="#e6d29a" strokeWidth="3" strokeDasharray="8 7" opacity=".75"/>
                <path d="M1350 3100L1362 3090L1374 3100M1430 3100L1442 3090L1454 3100" fill="none" stroke="#e3c77f" strokeWidth="3"/>
                <path d="M1670 3040V3070M1660 3050H1680" stroke="#53645b" strokeWidth="3"/>
                <circle className="mf-port-service-beacon" cx="1670" cy="3038" r="5" fill="#ffbd43"/>
              </g>
            </g>

            {/* MF GRAPHICS STAGE 24 · rail-mounted harbor crane, cargo rail wagon and pallet transfer */}
            <g className="mf-port-stage24" pointerEvents="none">
              <g className="mf-port-rail-crane" transform="translate(1190 2805)">
                <ellipse cx="0" cy="105" rx="84" ry="12" fill="#071619" opacity=".3"/>
                <path d="M-61 98L-48 8L-29 8L-18 98Z" fill="#d0a34b" stroke="#59482e" strokeWidth="4"/>
                <path d="M24 98L35 8L54 8L67 98Z" fill="#bd913f" stroke="#59482e" strokeWidth="4"/>
                <path d="M-53 8L-38 -23L49 -23L59 8Z" fill="#e0b75d" stroke="#604c2d" strokeWidth="4"/>
                <path d="M-38 -23L-13 -39L49 -39L49 -23Z" fill="#efd080" stroke="#6a552f" strokeWidth="3"/>
                <path d="M-31 -13L-20 -31M-14 -13L-3 -31M3 -13L14 -31M20 -13L31 -31M37 -13L47 -31" stroke="#725d37" strokeWidth="3"/>
                <g className="mf-port-rail-boom">
                  <path d="M-8 -34L-108 -77L-102 -89L-1 -48Z" fill="#d8ad54" stroke="#604b2c" strokeWidth="4"/>
                  <path d="M-105 -83L-135 -96L-130 -105L-99 -91Z" fill="#e4bf6c" stroke="#604b2c" strokeWidth="3"/>
                  <path d="M-129 -101V-7" stroke="#34494a" strokeWidth="3"/>
                  <g className="mf-port-rail-hoist">
                    <path d="M-129 -7V39" stroke="#273c3e" strokeWidth="3"/>
                    <path d="M-148 39H-110L-115 49H-143Z" fill="#394f4f" stroke="#1f3031" strokeWidth="3"/>
                    <g className="mf-port-rail-load">
                      <path d="M-145 49H-113V78H-145Z" fill="#b45b43" stroke="#603d35" strokeWidth="3"/>
                      <path d="M-137 51V76M-129 51V76M-121 51V76" stroke="#e7a18a" strokeWidth="2"/>
                      <path d="M-145 49H-113" stroke="#e1bd68" strokeWidth="3"/>
                    </g>
                  </g>
                </g>
                <path d="M-53 101H-17M24 101H66" stroke="#384849" strokeWidth="7"/>
                <g fill="#1d292a" stroke="#a5aaa0" strokeWidth="2"><circle cx="-42" cy="101" r="8"/><circle cx="51" cy="101" r="8"/></g>
                <g fill="#fff0ad"><circle cx="-49" cy="7" r="4"/><circle cx="57" cy="7" r="4"/></g>
              </g>
              <g className="mf-port-rail-track">
                <path d="M1085 2910H1375M1085 2922H1375" stroke="#455553" strokeWidth="5"/>
                <path d="M1100 2907V2925M1122 2907V2925M1144 2907V2925M1166 2907V2925M1188 2907V2925M1210 2907V2925M1232 2907V2925M1254 2907V2925M1276 2907V2925M1298 2907V2925M1320 2907V2925M1342 2907V2925M1364 2907V2925" stroke="#8b8c78" strokeWidth="4"/>
              </g>
              <g className="mf-port-rail-wagon" transform="translate(1280 2975)">
                <ellipse cx="0" cy="30" rx="68" ry="9" fill="#071619" opacity=".27"/>
                <path d="M-61 0H60V17H-61Z" fill="#455b59" stroke="#263b3a" strokeWidth="3"/>
                <path d="M-53 -5H51V1H-53Z" fill="#bd9d5e"/>
                <g className="mf-port-wagon-cargo">
                  <path d="M-48 -33H-10V-6H-48Z" fill="#c58b4d" stroke="#62472d" strokeWidth="2"/>
                  <path d="M-4 -38H38V-6H-4Z" fill="#a9b7a8" stroke="#53645b" strokeWidth="2"/>
                  <path d="M-42 -30V-9M-34 -30V-9M-26 -30V-9M-18 -30V-9" stroke="#e3bd7c" strokeWidth="2"/>
                  <path d="M3 -35V-9M14 -35V-9M25 -35V-9" stroke="#d6e0d0" strokeWidth="2"/>
                </g>
                <g fill="#1b2526" stroke="#aab0a5" strokeWidth="2"><circle cx="-43" cy="19" r="8"/><circle cx="43" cy="19" r="8"/></g>
              </g>
              <g className="mf-port-pallet-zone">
                <path d="M1110 2990H1154V2997H1110Z" fill="#8b6842" stroke="#4c3c2b" strokeWidth="2"/>
                <path d="M1115 2972H1150V2989H1115Z" fill="#c58d50" stroke="#62472d" strokeWidth="2"/>
                <path d="M1122 2975V2987M1133 2975V2987M1144 2975V2987" stroke="#e7c58a" strokeWidth="2"/>
                <g className="mf-port-pallet-crate">
                  <path d="M1165 2978H1195V3002H1165Z" fill="#b78046" stroke="#62472d" strokeWidth="2"/>
                  <path d="M1170 2983H1190M1170 2990H1190M1170 2997H1190" stroke="#e0bd7b" strokeWidth="2"/>
                </g>
              </g>
              <g className="mf-port-rail-safety">
                <path d="M1065 2965V2935M1054 2935H1076M1065 2935L1058 2925H1072Z" fill="none" stroke="#59645a" strokeWidth="4"/>
                <circle className="mf-port-rail-beacon" cx="1065" cy="2925" r="5" fill="#ffbd43"/>
                <path d="M1365 2970V2940M1354 2940H1376" stroke="#59645a" strokeWidth="4"/>
                <circle className="mf-port-rail-beacon mf-port-rail-beacon-red" cx="1365" cy="2940" r="5" fill="#f15c50"/>
                <path d="M1090 2942L1120 2942M1320 2942L1350 2942" stroke="#f0d38b" strokeWidth="3" strokeDasharray="7 6"/>
              </g>
            </g>

            {/* MF GRAPHICS STAGE 23 · dockside ship-to-shore crane, loading bay and synchronized container trucks */}
            <g className="mf-port-stage23" pointerEvents="none">
              <g className="mf-port-ship-crane mf-port-ship-crane-one" transform="translate(1510 2840)">
                <ellipse cx="0" cy="118" rx="72" ry="13" fill="#071619" opacity=".3"/>
                <path d="M-47 112L-35 15L-17 15L-10 112Z" fill="#c89a43" stroke="#59472d" strokeWidth="5"/>
                <path d="M18 112L27 15L45 15L54 112Z" fill="#b98939" stroke="#59472d" strokeWidth="5"/>
                <path d="M-42 15L-28 -18L38 -18L50 15Z" fill="#e0b75c" stroke="#5c4b30" strokeWidth="5"/>
                <path d="M-28 -18L-5 -35L45 -35L38 -18Z" fill="#efd080" stroke="#6a552f" strokeWidth="3"/>
                <path d="M-20 -8L-10 -26M-3 -8L7 -26M14 -8L24 -26M30 -8L40 -26" stroke="#715b35" strokeWidth="3"/>
                <g className="mf-port-ship-crane-boom">
                  <path d="M-7 -28L-92 -78L-86 -89L2 -43Z" fill="#d8ad54" stroke="#604b2c" strokeWidth="4"/>
                  <path d="M-86 -84L-119 -104L-114 -112L-80 -92Z" fill="#e4bf6c" stroke="#604b2c" strokeWidth="3"/>
                  <path d="M-112 -108L-112 -3" stroke="#3d5050" strokeWidth="3"/>
                  <path d="M-120 -3H-104L-108 6H-116Z" fill="#e1b858" stroke="#59472d" strokeWidth="2"/>
                  <g className="mf-port-ship-hoist">
                    <path d="M-112 6V50" stroke="#263c3e" strokeWidth="3"/>
                    <path d="M-136 50H-88L-94 60H-130Z" fill="#354b4c" stroke="#1e3031" strokeWidth="3"/>
                    <path d="M-128 60V68M-96 60V68" stroke="#34494a" strokeWidth="3"/>
                    <g className="mf-port-ship-container">
                      <path d="M-132 68H-92V103H-132Z" fill="#3d7881" stroke="#25474d" strokeWidth="3"/>
                      <path d="M-124 70V101M-115 70V101M-106 70V101M-97 70V101" stroke="#9bc6c0" strokeWidth="2"/>
                      <path d="M-132 68H-92" stroke="#e3bd66" strokeWidth="3"/>
                    </g>
                  </g>
                </g>
                <path d="M-37 18L-18 18M28 18H46" stroke="#fff0ae" strokeWidth="4"/>
                <g fill="#202b2b" stroke="#a5aaa0" strokeWidth="2"><circle cx="-30" cy="112" r="9"/><circle cx="39" cy="112" r="9"/></g>
                <g fill="#fff0ad"><circle cx="-39" cy="12" r="4"/><circle cx="47" cy="12" r="4"/></g>
              </g>
              <g className="mf-port-loading-warehouse" transform="translate(1370 2880)">
                <path d="M-4 24L62 -12L128 24V91H-4Z" fill="#8b9990" stroke="#394d4b" strokeWidth="4"/>
                <path d="M-4 24L62 -12L128 24" fill="none" stroke="#d5d1b7" strokeWidth="5"/>
                <path d="M8 28H116V88H8Z" fill="#596b68" stroke="#344744" strokeWidth="3"/>
                <path d="M18 35H53V88H18Z" fill="#263b3c" stroke="#b7aa83" strokeWidth="3"/>
                <path d="M71 35H106V88H71Z" fill="#263b3c" stroke="#b7aa83" strokeWidth="3"/>
                <g className="mf-port-warehouse-door mf-port-warehouse-door-one">
                  <path d="M18 36H53V86H18Z" fill="#a77b43" stroke="#51442e" strokeWidth="3"/>
                  <path d="M22 43H49M22 52H49M22 61H49M22 70H49M22 79H49" stroke="#e0bd73" strokeWidth="2"/>
                </g>
                <g className="mf-port-warehouse-door mf-port-warehouse-door-two">
                  <path d="M71 36H106V86H71Z" fill="#9a7040" stroke="#51442e" strokeWidth="3"/>
                  <path d="M75 43H102M75 52H102M75 61H102M75 70H102M75 79H102" stroke="#e0bd73" strokeWidth="2"/>
                </g>
                <path d="M-15 91H140" stroke="#d9c99d" strokeWidth="4"/>
                <g fill="#ffe4a0"><circle cx="12" cy="19" r="4"/><circle cx="112" cy="19" r="4"/></g>
              </g>
              <g className="mf-port-stage23-truck mf-port-stage23-truck-one" transform="translate(1600 2990)">
                <ellipse cx="0" cy="24" rx="72" ry="10" fill="#071619" opacity=".3"/>
                <path d="M-62 -7H22V17H-62Z" fill="#b84e3e" stroke="#563a32" strokeWidth="3"/>
                <path d="M22 -7H48L67 7V17H22Z" fill="#d6b16a" stroke="#59482f" strokeWidth="3"/>
                <path d="M34 -3H47L59 7H34Z" fill="#8db9c0" stroke="#455d5d" strokeWidth="2"/>
                <path d="M-56 -4H17" stroke="#e7a18a" strokeWidth="2"/>
                <g className="mf-port-truck-container">
                  <path d="M-57 -39H20V-8H-57Z" fill="#477f8b" stroke="#2d5058" strokeWidth="3"/>
                  <path d="M-47 -37V-10M-33 -37V-10M-19 -37V-10M-5 -37V-10M9 -37V-10" stroke="#a4c9c4" strokeWidth="2"/>
                  <path d="M-57 -39H20" stroke="#e2bf69" strokeWidth="3"/>
                </g>
                <g fill="#1b2526" stroke="#aab0a5" strokeWidth="2"><circle cx="-39" cy="18" r="9"/><circle cx="47" cy="18" r="9"/></g>
                <circle cx="64" cy="8" r="3" fill="#fff0a7"/>
              </g>
              <g className="mf-port-stage23-truck mf-port-stage23-truck-two" transform="translate(1740 3028) scale(.82)">
                <ellipse cx="0" cy="22" rx="70" ry="9" fill="#071619" opacity=".26"/>
                <path d="M-60 -6H20V16H-60Z" fill="#d2d5c8" stroke="#53615a" strokeWidth="3"/>
                <path d="M20 -6H46L64 7V16H20Z" fill="#b88d49" stroke="#59482f" strokeWidth="3"/>
                <path d="M32 -2H45L56 7H32Z" fill="#8db9c0" stroke="#455d5d" strokeWidth="2"/>
                <g className="mf-port-truck-container">
                  <path d="M-55 -37H16V-7H-55Z" fill="#b65c45" stroke="#603d35" strokeWidth="3"/>
                  <path d="M-44 -35V-9M-31 -35V-9M-18 -35V-9M-5 -35V-9M8 -35V-9" stroke="#e6a18a" strokeWidth="2"/>
                </g>
                <g fill="#1b2526" stroke="#aab0a5" strokeWidth="2"><circle cx="-38" cy="17" r="9"/><circle cx="45" cy="17" r="9"/></g>
              </g>
              <g className="mf-port-stage23-safety">
                <path d="M1325 2980V2940M1312 2940H1338M1325 2940L1317 2928H1333Z" fill="none" stroke="#58645b" strokeWidth="4"/>
                <circle className="mf-port-stage23-beacon" cx="1325" cy="2928" r="5" fill="#ffbf4c"/>
                <path d="M1830 2995V2955M1818 2955H1842" stroke="#58645b" strokeWidth="4"/>
                <circle className="mf-port-stage23-beacon mf-port-stage23-beacon-red" cx="1830" cy="2955" r="5" fill="#f15c4d"/>
                <path d="M1488 2997H1575M1500 3008H1588M1660 2976H1718" stroke="#f0d38b" strokeWidth="3" strokeDasharray="8 7" opacity=".8"/>
              </g>
            </g>
            <g className="mf-harbor-buoys" fill="#f0b84f" stroke="#6e5432" strokeWidth="2">
              <circle cx="1030" cy="3075" r="7"/><circle cx="1460" cy="3110" r="7"/><circle cx="1855" cy="3070" r="7"/>
            </g>
          </g>
</svg>}
      </div>
      <div className="map-buildings">
        {cityStructures.filter(b=>publicCityBuildingTypes.includes(b.building_type)).map(b => {const p=cityStructurePositions.get(b.id);if(!p)return null;return <button key={b.id} className={'shared-city-building type-'+b.building_type} style={{left:(p.x/2600*100)+'%',top:(p.y/3200*100)+'%'}} title={b.display_name} onClick={()=>adminMode?onSelectCityLot({x:p.x,y:p.y,record:b}):onVisitCityBuilding(b)}><span>{({bank:'＄',police:'★',hospital:'✚',city_hall:'✦',office:'▤',park:'♣',factory:'⚙',garage:'⚒',nightclub:'♫',warehouse:'▦',jewelry:'◇',car_factory:'▰',fashion_brand:'✂',safehouse:'◆',tower:'▥',apartment:'▤',residential:'⌂'})[b.building_type]||'⌂'}</span><small>{b.display_name}</small></button>;})}
        {adminMode && cityAdminBuildSlots.map((p,i)=><button key={'admin-safe-slot-'+i} className="admin-building-hit admin-special-hit" style={{left:(p.x/2600*100)+'%',top:(p.y/3200*100)+'%'}} onClick={()=>onSelectCityLot({x:p.x,y:p.y,record:null})} aria-label="Assign building to an empty off-street city parcel"><span>＋</span></button>)}
        {plots.filter(p => !p.built).map(p => {const position=plotPositions.get(p.id);if(!position)return null;return <button key={p.id} className={'land-plot '+(p.owned ? 'owned ' : '')+(selectedPlot === p.id ? 'chosen' : '')} style={{ left: (position.x / 2600 * 100) + '%', top: (position.y / 3200 * 100) + '%' }} onClick={() => onSelectPlot(p.id)}><span>{p.owned ? '⌂' : '+'}</span><small>{p.owned ? 'OWNED LAND' : 'FOR SALE'}</small></button>;})}
        {buildings.map(b => {const position=personalBuildingPositions.get(b.id);if(!position)return null;return <button key={b.id} className={'building '+(selected === b.id ? 'chosen' : '')} style={{ left: (position.x/2600*100)+'%', top: (position.y/3200*100)+'%' }} onClick={() => onSelect(b.id)}>
          <span className="building-icon">{b.icon}</span><span className="building-label">{b.name}</span>
        </button>;})}
        <div className="player-presence-layer">
          <div className={'player-map-marker '+(isWalking?'is-walking':'')} style={{left:(playerPosition.x/2600*100)+'%',top:(playerPosition.y/3200*100)+'%'}}><span>{(profile?.username||'P').slice(0,1).toUpperCase()}</span><small>{profile?.username||'YOU'}</small></div>
          {onlinePlayers.map((p,i)=><div key={p.user_id||i} className="player-map-marker other-player" style={{left:(Number(p.x)/2600*100)+'%',top:(Number(p.y)/3200*100)+'%'}}><span>{String(p.username||'P').slice(0,1).toUpperCase()}</span><small>{p.username||'PLAYER'}</small></div>)}
        </div>
      </div>
    </div>
    <div className="map-clock" aria-label="Iran local time"><span>IRAN</span><b>{iranClock.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}</b></div>
    <div className="map-compass">N ↑</div>
    <div className="map-controls"><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(1.2)} aria-label="Zoom in">+</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => zoomBy(1/1.2)} aria-label="Zoom out">−</button><button type="button" onPointerDown={e=>e.stopPropagation()} onClick={() => {const rect=viewport.current?.getBoundingClientRect();if(rect){const zoom=clamp(Math.min(rect.width/worldWidth,rect.height/worldHeight)*.96,.035,.65);setView({x:0,y:0,zoom});}}} aria-label="Fit island">⌖</button><button type="button" className={cameraMode==='follow'?'camera-active':''} onPointerDown={e=>e.stopPropagation()} onClick={()=>{const next=cameraMode==='follow'?'free':'follow';setCameraMode(next);if(next==='follow')centerPlayerAt(playerPosition);}} aria-label="Toggle follow camera">{cameraMode==='follow'?'◎':'◉'}</button></div>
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

function StorefrontArt({kind}) {
  return <div aria-hidden="true" style={{height:104,borderRadius:12,overflow:'hidden',background:'linear-gradient(145deg,#26363a,#111b20)',display:'grid',placeItems:'center',position:'relative'}}>
    <div style={{position:'absolute',inset:0,background:'radial-gradient(circle at 50% 0%,rgba(212,175,92,.22),transparent 65%)'}}/>
    <svg viewBox="0 0 180 100" width="100%" height="100%">
      <path d="M20 83H160" stroke="#718087" strokeWidth="2" opacity=".6"/>
      {kind==='general'&&<g><path d="M40 42L50 23H130L140 42V79H40Z" fill="#263c43" stroke="#d5b46d" strokeWidth="2"/><path d="M35 42H145L137 54H43Z" fill="#c59b52" stroke="#e6ca8c" strokeWidth="1.5"/><path d="M49 54H131V79H49Z" fill="#17272d"/><path d="M58 59H82V79H58ZM99 59H122V72H99Z" fill="#79a5a8" opacity=".8"/><path d="M84 59H96V79H84Z" fill="#c59b52"/><path d="M56 31H124" stroke="#e8d6aa" strokeWidth="3" strokeLinecap="round"/></g>}
      {kind==='gun'&&<g><path d="M40 42L50 23H130L140 42V79H40Z" fill="#303b3e" stroke="#d5b46d" strokeWidth="2"/><path d="M35 42H145L137 54H43Z" fill="#59656a" stroke="#d5b46d" strokeWidth="1.5"/><path d="M50 55H130V79H50Z" fill="#172126"/><path d="M62 64H116" stroke="#d5b46d" strokeWidth="4" strokeLinecap="round"/><path d="M88 58L97 64L88 70L79 64Z" fill="#c59b52"/><circle cx="88" cy="64" r="15" fill="none" stroke="#c59b52" strokeWidth="1.5" opacity=".65"/><path d="M88 48V54M88 74V80M72 64H78M98 64H104" stroke="#e4c783" strokeWidth="1.5"/></g>}
      {kind==='cars'&&<g><path d="M33 58L43 45Q47 40 56 40H119Q127 40 132 47L145 58V75H33Z" fill="#263c43" stroke="#d5b46d" strokeWidth="2"/><path d="M54 43H116L127 57H44Z" fill="#80a5ad" opacity=".85"/><path d="M34 61H144" stroke="#e5c477" strokeWidth="2"/><circle cx="57" cy="75" r="9" fill="#11191c" stroke="#b6c0c1" strokeWidth="3"/><circle cx="121" cy="75" r="9" fill="#11191c" stroke="#b6c0c1" strokeWidth="3"/><path d="M25 83H155" stroke="#718087" strokeWidth="2"/></g>}
    </svg>
  </div>;
}

function StorefrontJobsPanel() {
  const [kind,setKind]=useState('general_shop'),[businessName,setBusinessName]=useState(''),[shopType,setShopType]=useState('jewelry'),[unitId,setUnitId]=useState('');
  const [units,setUnits]=useState([]),[walletBalance,setWalletBalance]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[messageError,setMessageError]=useState(false);
  const choices=[{id:'general_shop',title:'فروشگاه معمولی',fee:1000,capital:50000,art:'general'},{id:'gun_shop',title:'گان شاپ',fee:2000,capital:50000,art:'gun'},{id:'car_showroom',title:'نمایشگاه خودرو',fee:2000,capital:100000,art:'cars'}];
  const selectedBusiness=choices.find(x=>x.id===kind);
  const money=n=>Number(n||0).toLocaleString('en-US');
  const loadRequirements=useCallback(async()=>{
    setLoading(true);
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setUnits([]);setWalletBalance(null);setLoading(false);setMessage('برای استعلام، ابتدا وارد حساب کاربری شو.');setMessageError(true);return;}
    const [unitResult,walletResult,shopsResult,officesResult]=await Promise.all([
      supabase.from('residential_units').select('id,unit_number,floor_number,price,building:residential_buildings(name,building_type)').eq('owner_id',user.id).eq('property_use','shop').order('unit_number'),
      supabase.from('player_wallets').select('balance').eq('user_id',user.id).maybeSingle(),
      supabase.from('player_general_shops').select('unit_id').eq('owner_id',user.id),
      supabase.from('player_commercial_offices').select('unit_id,status').eq('user_id',user.id).eq('status','active')
    ]);
    const errors=[unitResult.error,walletResult.error,shopsResult.error,officesResult.error].filter(Boolean);
    if(errors.length){setMessage('استعلام اطلاعات با خطا مواجه شد: '+errors[0].message);setMessageError(true);setUnits([]);setWalletBalance(null);}
    else {
      const used=new Set([...(shopsResult.data||[]).map(x=>x.unit_id),...(officesResult.data||[]).map(x=>x.unit_id)]);
      setUnits((unitResult.data||[]).filter(u=>u.building?.building_type==='commercial'&&!used.has(u.id)));
      setWalletBalance(Number(walletResult.data?.balance||0));
    }
    setLoading(false);
  },[]);
  useEffect(()=>{loadRequirements();},[loadRequirements]);
  const confirm=async()=>{
    setMessage('');
    if(businessName.trim().length<2){setMessage('نام کسب‌وکار باید حداقل ۲ حرف داشته باشد.');setMessageError(true);return;}
    if(!unitId){setMessage('برای ثبت این شغل باید یک واحد خالی و واجد شرایط در املاک داشته باشی.');setMessageError(true);return;}
    if(walletBalance===null||walletBalance<selectedBusiness.capital){setMessage('سرمایه موردنیاز در کیف پول موجود نیست. سرمایه کسر نمی‌شود.');setMessageError(true);return;}
    if(walletBalance<selectedBusiness.fee){setMessage('موجودی برای پرداخت هزینه مجوز کافی نیست.');setMessageError(true);return;}
    setBusy(true);
    const {data,error}=await supabase.rpc('register_storefront_job_application_v1',{p_business_type:kind,p_unit_id:unitId,p_business_name:businessName.trim(),p_shop_type:kind==='general_shop'?shopType:null,p_request_id:crypto.randomUUID()});
    setBusy(false);
    if(error){setMessage(error.message==='INSUFFICIENT_STARTUP_CAPITAL'?'سرمایه موردنیاز در کیف پول موجود نیست.':error.message==='SHOP_PROPERTY_NOT_OWNED'?'مالکیت واحد تأیید نشد.':error.message==='SHOP_UNIT_REQUIRED'?'این ملک واحد شاپ واجد شرایط نیست.':error.message==='INSUFFICIENT_FUNDS'?'موجودی برای هزینه مجوز کافی نیست.':'ثبت شغل انجام نشد: '+error.message);setMessageError(true);await loadRequirements();return;}
    setMessage('شغل با موفقیت ثبت شد. هزینه مجوز 
  const jobs=[
    {id:'hospital',name:'بیمارستان',salary:800,degree:'پرستاری',icon:'✚',tone:'#3d9f91',desc:'خدمات درمانی و مراقبت از شهروندان'},
    {id:'police',name:'کارمند پلیس',salary:800,degree:'افسری',icon:'★',tone:'#5b83bd',desc:'حفظ امنیت و اجرای قانون در شهر'},
    {id:'municipality',name:'کارمند شهرداری',salary:900,degree:'مدیریت',icon:'🏛',tone:'#b68b4b',desc:'مدیریت خدمات و امور شهری'},
    {id:'bank',name:'کارمند بانک',salary:700,degree:'مدیریت',icon:'▥',tone:'#8b79bd',desc:'ارائه خدمات مالی و بانکی'}
  ];
  const [selected,setSelected]=useState(()=>{try{return localStorage.getItem('mf-government-job')||'';}catch{return '';}});
  const [accepted,setAccepted]=useState(false);
  const [activeJobTab,setActiveJobTab]=useState('government');
  const [notice,setNotice]=useState('');
  const [saved,setSaved]=useState(false);
  useEffect(()=>{try{setSaved(Boolean(localStorage.getItem('mf-government-job')));}catch{}},[]);
  const confirm=()=>{
    if(!selected){setNotice('ابتدا یکی از مشاغل دولتی را انتخاب کن.');return;}
    if(!accepted){setNotice('برای ثبت شغل، پذیرش قوانین الزامی است.');return;}
    try{localStorage.setItem('mf-government-job',selected);}catch{}
    setSaved(true);setNotice('درخواست شغل دولتی ثبت شد.');
  };
  const active=jobs.find(j=>j.id===selected);
  return <section className="mf-profile-modal" style={{maxWidth:680,maxHeight:'90vh',overflowY:'auto'}}>
    <header className="mf-modal-head"><div><p className="eyebrow">مدیریت من ← شغل من</p><h2>شغل من</h2></div><button onClick={onClose} aria-label="Close jobs">×</button></header>
    <div style={{padding:'12px 16px 20px'}}>
      <nav style={{display:'flex',gap:8,marginBottom:16,overflowX:'auto'}}>
        <button type="button" onClick={()=>setActiveJobTab('government')} style={{padding:'9px 14px',borderRadius:10,border:activeJobTab==='government'?'1px solid rgba(198,158,82,.5)':'1px solid transparent',background:activeJobTab==='government'?'rgba(198,158,82,.2)':'rgba(255,255,255,.045)',color:'inherit',fontWeight:800,whiteSpace:'nowrap'}}>شغل دولتی</button>
        <button type="button" onClick={()=>setActiveJobTab('store')} style={{padding:'9px 14px',borderRadius:10,border:activeJobTab==='store'?'1px solid rgba(198,158,82,.5)':'1px solid transparent',background:activeJobTab==='store'?'rgba(198,158,92,.2)':'rgba(255,255,255,.045)',color:'inherit',fontWeight:800,whiteSpace:'nowrap'}}>فروشگاه</button>
        <span style={{padding:'9px 14px',borderRadius:10,background:'rgba(255,255,255,.045)',opacity:.45,whiteSpace:'nowrap'}}>شغل غیرقانونی</span>
      </nav>
      {activeJobTab==='government'?<><p style={{opacity:.72,fontSize:13,margin:'0 0 14px'}}>برای ثبت شغل دولتی، یکی از موقعیت‌های زیر را انتخاب کن.</p>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10}}>
        {jobs.map(job=><button key={job.id} type="button" onClick={()=>{setSelected(job.id);setNotice('');}} aria-pressed={selected===job.id} style={{textAlign:'right',padding:14,borderRadius:14,border:selected===job.id?'2px solid #c9a45c':'1px solid rgba(255,255,255,.13)',background:selected===job.id?'rgba(201,164,92,.13)':'rgba(255,255,255,.045)',color:'inherit'}}>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:10}}>
            <span style={{width:52,height:52,display:'grid',placeItems:'center',borderRadius:12,background:job.tone+'28',border:'1px solid '+job.tone+'80',color:job.tone,fontSize:28}}>{job.icon}</span>
            <span><strong style={{display:'block',fontSize:16}}>{job.name}</strong><small style={{opacity:.65}}>{job.desc}</small></span>
          </div>
          <div style={{display:'grid',gap:6,fontSize:13}}>
            <span>حقوق روزانه: <b style={{color:'#d8b66d'}}>{job.salary.toLocaleString('fa-IR')} دلار</b></span>
            <span>مدرک موردنیاز: <b>{job.degree}</b></span>
            <span>امکان انتخاب شغل دوم غیردولتی: <b>دارد</b></span>
          </div>
          <div style={{marginTop:10,fontSize:12,color:selected===job.id?'#e5c77f':'#9ba4ad'}}>{selected===job.id?'✓ انتخاب‌شده':'برای انتخاب لمس کن'}</div>
        </button>)}
      </div>
      <div style={{marginTop:14,padding:13,borderRadius:12,background:'rgba(255,255,255,.045)',border:'1px solid rgba(255,255,255,.1)',fontSize:13,lineHeight:1.9}}>
        <b>شرط مدرک دانشگاهی</b>
        <p style={{margin:'4px 0 0',opacity:.75}}>مدرک رشته مرتبط باید از سامانه دانشگاهی استعلام و تأیید شود. اتصال استعلام به سامانه آموزشی در مرحله بعدی یکپارچه‌سازی می‌شود.</p>
      </div>
      <div style={{marginTop:12,padding:13,borderRadius:12,background:'rgba(180,65,65,.09)',border:'1px solid rgba(190,90,90,.24)',fontSize:13,lineHeight:1.9}}>
        <b>قانون تخلف</b>
        <p style={{margin:'4px 0 0'}}>بازیکن دارای شغل دولتی، در صورت ارتکاب سرقت، با اولین دستگیری توسط پلیس از شغل دولتی اخراج می‌شود.</p>
      </div>
      <label style={{display:'flex',alignItems:'flex-start',gap:9,margin:'16px 2px',fontSize:13,lineHeight:1.8}}>
        <input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} style={{width:18,height:18,marginTop:3,accentColor:'#c9a45c'}}/>
        <span>موارد بالا و قوانین مربوط به شغل دولتی را قبول دارم.</span>
      </label>
      {active&&<p style={{fontSize:12,opacity:.7}}>انتخاب فعلی: {active.name}{saved?' · ثبت‌شده در این مرورگر':''}</p>}
      {notice&&<p role="status" style={{fontSize:13,color:notice.includes('ثبت شد')?'#8fd2a5':'#e5b978'}}>{notice}</p>}
      <button type="button" onClick={confirm} style={{width:'100%',padding:13,border:0,borderRadius:12,background:'linear-gradient(135deg,#d4b36c,#96713a)',color:'#17130d',fontWeight:900,fontSize:15}}>تأیید و ثبت شغل</button>
      <p style={{fontSize:11,opacity:.5,margin:'10px 0 0'}}>ثبت شغل دولتی در این بخش طبق سازوکار فعلی انجام می‌شود.</p></>:<StorefrontJobsPanel/>}
    </div>
  </section>;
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
  const [managementOpen,setManagementOpen]=useState(false), [myJobsOpen,setMyJobsOpen]=useState(false);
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
  const [taxiDriverShareDraft,setTaxiDriverShareDraft]=useState('');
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
  const [crimeCooldowns, setCrimeCooldowns] = useState({});
  const [crimeArrests, setCrimeArrests] = useState(0);
  const [jailUntil, setJailUntil] = useState(0);
  const [criminalRecord, setCriminalRecord] = useState(false);
  const [dealerCatalog,setDealerCatalog]=useState([]), [dealerInventory,setDealerInventory]=useState([]), [dealerAccount,setDealerAccount]=useState(null), [dealerLedger,setDealerLedger]=useState([]), [dealerCategory,setDealerCategory]=useState('economy'), [dealerBusy,setDealerBusy]=useState(false);
  const [vehicleMarketListings,setVehicleMarketListings]=useState([]), [myMarketVehicles,setMyMarketVehicles]=useState([]), [vehicleMarketPrice,setVehicleMarketPrice]=useState({}), [vehicleMarketBusy,setVehicleMarketBusy]=useState(false);
  const [bankTransactions,setBankTransactions]=useState([]), [bankBusinessSummary,setBankBusinessSummary]=useState([]), [bankAdminVehicles,setBankAdminVehicles]=useState([]), [bankDebts,setBankDebts]=useState([]), [bankLoans,setBankLoans]=useState([]), [bankCollateral,setBankCollateral]=useState([]), [bankProperties,setBankProperties]=useState([]), [bankVehicles,setBankVehicles]=useState([]), [bankSettings,setBankSettings]=useState(null), [bankTreasury,setBankTreasury]=useState(null), [bankAdminLoans,setBankAdminLoans]=useState([]), [bankAdminDebts,setBankAdminDebts]=useState([]), [bankOwnedAssets,setBankOwnedAssets]=useState([]), [bankProfession,setBankProfession]=useState('taxi'), [bankAssetType,setBankAssetType]=useState('property'), [bankAssetId,setBankAssetId]=useState(''), [bankVehiclePriceId,setBankVehiclePriceId]=useState(''), [bankVehiclePrice,setBankVehiclePrice]=useState(''), [bankDebtUserId,setBankDebtUserId]=useState(''), [bankDebtAmount,setBankDebtAmount]=useState(''), [bankBusy,setBankBusy]=useState(false);
  const [taxiVehicles,setTaxiVehicles]=useState([]);
  const [taxiFleet,setTaxiFleet]=useState([]);
  const [taxiCompany,setTaxiCompany]=useState(false);
  const [taxiCompanyName,setTaxiCompanyName]=useState('');
  const [taxiTermsAccepted,setTaxiTermsAccepted]=useState(false);
  const [taxiRegistrationStatus,setTaxiRegistrationStatus]=useState(null);
  const [taxiModelDraft,setTaxiModelDraft]=useState('');
  const [taxiPlateDraft,setTaxiPlateDraft]=useState('');
  const [taxiBusy,setTaxiBusy]=useState(false);
  const [taxiContracts,setTaxiContracts]=useState([]);
  const [taxiTargetCompany,setTaxiTargetCompany]=useState('');
  const [taxiSelectedVehicle,setTaxiSelectedVehicle]=useState('');
  const [taxiDailyRent,setTaxiDailyRent]=useState('');
  const [taxiDuration,setTaxiDuration]=useState('30');
  const [taxiCompanies,setTaxiCompanies]=useState([]);
  const [taxiRideRows,setTaxiRideRows]=useState([]);
  const [taxiDrivers,setTaxiDrivers]=useState([]);
  const [taxiDriverInvites,setTaxiDriverInvites]=useState([]);
  const [taxiPendingDrivers,setTaxiPendingDrivers]=useState([]);
  const [taxiDriverMembership,setTaxiDriverMembership]=useState([]);
  const [taxiDriverDraft,setTaxiDriverDraft]=useState('');
  const [taxiLedger,setTaxiLedger]=useState([]);
  const [taxiPickup,setTaxiPickup]=useState('');
  const [taxiDestination,setTaxiDestination]=useState('');
  const [taxiSelectedCompany,setTaxiSelectedCompany]=useState('');
  const [realEstateUnits,setRealEstateUnits]=useState([]);
  const [realEstateAgents,setRealEstateAgents]=useState([]);
  const [realEstateListings,setRealEstateListings]=useState([]);
  const [realEstateLedger,setRealEstateLedger]=useState([]);
  const [realEstateUnitId,setRealEstateUnitId]=useState('');
  const [realEstateAgentId,setRealEstateAgentId]=useState('');
  const [realEstatePrice,setRealEstatePrice]=useState('');
  const [realEstateBusy,setRealEstateBusy]=useState(false);
  const [realEstateMyAgency,setRealEstateMyAgency]=useState(false);
  const [legalCases,setLegalCases]=useState([]);
  const [legalLedger,setLegalLedger]=useState([]);
  const [lawyerProgress,setLawyerProgress]=useState(null);
  const [isLawyer,setIsLawyer]=useState(false);
  const [legalDefendantId,setLegalDefendantId]=useState('');
  const [legalClaimAmount,setLegalClaimAmount]=useState('');
  const [legalSummary,setLegalSummary]=useState('');
  const [legalAwardDrafts,setLegalAwardDrafts]=useState({});
  const [legalBusy,setLegalBusy]=useState(false);
  const [isJudge,setIsJudge]=useState(false);
  const [isGunShop,setIsGunShop]=useState(false);
  const [gunShopOwnerId,setGunShopOwnerId]=useState('');
  const [isGunShopOwner,setIsGunShopOwner]=useState(false);
  const [generalShops,setGeneralShops]=useState([]);
  const [generalShopUnits,setGeneralShopUnits]=useState([]);
  const [generalShopInvites,setGeneralShopInvites]=useState([]);
  const [generalShopEmployees,setGeneralShopEmployees]=useState([]);
  const [generalShopPayroll,setGeneralShopPayroll]=useState([]);
  const [generalShopLedger,setGeneralShopLedger]=useState([]);
  const [generalShopPayments,setGeneralShopPayments]=useState([]);
  const [generalShopName,setGeneralShopName]=useState('');
  const [generalShopType,setGeneralShopType]=useState('general');
  const [generalShopUnitId,setGeneralShopUnitId]=useState('');
  const [generalShopSelected,setGeneralShopSelected]=useState('');
  const [generalShopEmployeeId,setGeneralShopEmployeeId]=useState('');
  const [generalShopFundAmount,setGeneralShopFundAmount]=useState('');
  const [generalShopLoanAssetType,setGeneralShopLoanAssetType]=useState('property');
  const [generalShopLoanAssetId,setGeneralShopLoanAssetId]=useState('');
  const [generalShopBusy,setGeneralShopBusy]=useState(false);
  const [gunCatalog,setGunCatalog]=useState([]);
  const [gunInventory,setGunInventory]=useState([]);
  const [gunEmployees,setGunEmployees]=useState([]);
  const [gunLedger,setGunLedger]=useState([]);
  const [gunProductCodeDraft,setGunProductCodeDraft]=useState('');
  const [gunPriceDraft,setGunPriceDraft]=useState('');
  const [gunStockDraft,setGunStockDraft]=useState('');
  const [gunEmployeeIdDraft,setGunEmployeeIdDraft]=useState('');
  const [gunEmployeeRoleDraft,setGunEmployeeRoleDraft]=useState('sales');
  const [gunBuyShopDraft,setGunBuyShopDraft]=useState('');
  const [gunBuyCodeDraft,setGunBuyCodeDraft]=useState('');
  const [gunBuyQtyDraft,setGunBuyQtyDraft]=useState('1');
  const [gunAdminCode,setGunAdminCode]=useState('');
  const [gunAdminName,setGunAdminName]=useState('');
  const [gunAdminMin,setGunAdminMin]=useState('');
  const [gunAdminMax,setGunAdminMax]=useState('');
  const [gunAdminReduction,setGunAdminReduction]=useState('0');
  const [gunAdminCriminal,setGunAdminCriminal]=useState(false);
  const [gunAdminStockOwner,setGunAdminStockOwner]=useState('');
  const [gunAdminStockCode,setGunAdminStockCode]=useState('');
  const [gunAdminStockQty,setGunAdminStockQty]=useState('');
  const [gunBusy,setGunBusy]=useState(false);
  const [adminCatalogCars,setAdminCatalogCars]=useState([]);
  const [adminCatalogGuns,setAdminCatalogGuns]=useState([]);
  const [adminCatalogBusy,setAdminCatalogBusy]=useState(false);
  const [adminCarId,setAdminCarId]=useState('');
  const [adminCarBrand,setAdminCarBrand]=useState('');
  const [adminCarModel,setAdminCarModel]=useState('');
  const [adminCarCategory,setAdminCarCategory]=useState('economy');
  const [adminCarPrice,setAdminCarPrice]=useState('');

  const [judgeRequests,setJudgeRequests]=useState([]);
  const [judgeAppointment,setJudgeAppointment]=useState(null);
  const [activeJudges,setActiveJudges]=useState([]);
  const [specialtyTask, setSpecialtyTask] = useState(null);
  const [claimedSpecialtyTask, setClaimedSpecialtyTask] = useState(null);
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
      try {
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
      let loadedCrimeState=null;
      if(loadedEconomyMode==='wallet'){
        const {data:crimeState,error:crimeStateError}=await supabase.rpc('get_player_crime_state_wallet_v1');
        if(crimeStateError)console.warn('Crime state:',crimeStateError.message); else loadedCrimeState=crimeState;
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
        if (loadedEconomyMode==='wallet' && loadedCrimeState){
          setCrimeCooldowns(loadedCrimeState.cooldowns||{});
          setCrimeArrests(Number(loadedCrimeState.arrests)||0);
          const op=loadedCrimeState.active_operation;
          if(op)setActiveJob({id:'crime-'+op.crime_type,title:op.title,crimeType:op.crime_type,alertId:op.alert_id,scene:op.scene,startedAt:Date.parse(op.started_at),endsAt:Date.parse(op.ends_at)});
          else setActiveJob(null);
        }else{
          if (data.crimeCooldowns) setCrimeCooldowns(data.crimeCooldowns);
          if (Number.isFinite(data.crimeArrests)) setCrimeArrests(data.crimeArrests);
        }
        if (Number.isFinite(data.jailUntil)) setJailUntil(data.jailUntil);
        setCriminalRecord(Boolean(data.criminalRecord));
        if (Array.isArray(data.familyMembers)) setFamilyMembers(data.familyMembers);
        if (Number.isFinite(data.incomeCollectedAt)) setIncomeCollectedAt(data.incomeCollectedAt);
      }
      setSaveReady(true);
      } catch (loadError) {
        console.error('Player initialization failed:', loadError);
        setProfile(current => current ?? {
          username: user.user_metadata?.username || user.email?.split('@')[0] || 'PLAYER',
          family_name: user.user_metadata?.family_name || 'New Family',
          created_at: user.created_at
        });
        setNotice('Some player data could not be loaded. You can enter the city; please refresh later.');
        setSaveReady(true);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    loadPlayer();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  async function loadResidentialUnits(buildingId) {
    setResidentialBusy(true);
    const {data:units,error}=await supabase.from('residential_units').select('*').eq('building_id',buildingId).order('unit_number');
    if(error){setNotice('Could not load apartment units: '+error.message);setResidentialBusy(false);return;}
    const ownerIds=[...new Set((units||[]).map(u=>u.owner_id).filter(Boolean))];
    const unitIds=(units||[]).map(u=>u.id);
    let profilesById={},officeByUnit={},shopByUnit={};
    const [ownersResult,officesResult,shopsResult]=await Promise.all([
      ownerIds.length?supabase.from('profiles').select('id,username').in('id',ownerIds):Promise.resolve({data:[]}),
      unitIds.length?supabase.from('player_commercial_offices').select('unit_id,office_type,status').in('unit_id',unitIds).eq('status','active'):Promise.resolve({data:[]}),
      unitIds.length?supabase.from('player_general_shops').select('unit_id,shop_name,status').in('unit_id',unitIds).neq('status','closed'):Promise.resolve({data:[]})
    ]);
    if(ownersResult.error||officesResult.error||shopsResult.error){setNotice('Could not load property business details.');setResidentialBusy(false);return;}
    profilesById=Object.fromEntries((ownersResult.data||[]).map(p=>[p.id,p.username]));
    officeByUnit=Object.fromEntries((officesResult.data||[]).map(o=>[o.unit_id,o]));
    shopByUnit=Object.fromEntries((shopsResult.data||[]).map(shop=>[shop.unit_id,shop]));
    const officeNames={general:'GENERAL BUSINESS',real_estate:'REAL ESTATE AGENCY',taxi:'TAXI COMPANY',lawyer:'LAW OFFICE',judge:'JUDICIAL OFFICE',gun_shop:'GUN SHOP'};
    setResidentialUnits((units||[]).map(u=>({...u,
      owner_username:u.owner_id?(profilesById[u.owner_id]||'PLAYER'):null,
      business_label:shopByUnit[u.id]?.shop_name||(officeByUnit[u.id]?officeNames[officeByUnit[u.id].office_type]||'REGISTERED BUSINESS':null)
    })));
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
    if(economyMode!=='wallet' && cash < Number(unit.price)){setNotice('Not enough cash to buy this property.');return;}
    setResidentialBusy(true);
    const purchaseRpc=unit.property_use==='shop'?'purchase_city_shop_wallet_v1':'purchase_residential_unit_wallet_v1';
    const {data,error}=economyMode==='wallet'
      ? await supabase.rpc(purchaseRpc,{p_unit_id:unit.id,p_request_id:crypto.randomUUID()})
      : await supabase.rpc('purchase_residential_unit',{p_unit_id:unit.id});
    if(error){
      const message=error.message.includes('UNIT_ALREADY_SOLD')?'This property has just been purchased by another player.':
        error.message.includes('NOT_ENOUGH_CASH')?'Not enough cash to buy this property.':
        error.message.includes('NOT_A_CITY_SHOP')?'This shop is not available for purchase.':error.message;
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
      const save_data = { cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord };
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
  }, [session?.user?.id, saveReady, economyMode, cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord]);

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
    supabase.from('taxi_economy_settings').select('daily_base_per_active_taxi,completed_ride_fare,driver_share_percent').eq('singleton',true).maybeSingle()
      .then(({data})=>{if(alive&&data){setTaxiDailyBaseDraft(data.daily_base_per_active_taxi==null?'':String(data.daily_base_per_active_taxi));setTaxiRideFareDraft(data.completed_ride_fare==null?'':String(data.completed_ride_fare));setTaxiDriverShareDraft(data.driver_share_percent==null?'':String(data.driver_share_percent));}});
    return ()=>{alive=false;};
  },[session?.user?.id,isCityAdmin]);

  async function saveTaxiRates(){
    if(!isCityAdmin||inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''||taxiDriverShareDraft.trim()==='')return;
    const base=Number(taxiDailyBaseDraft),fare=Number(taxiRideFareDraft),driverShare=Number(taxiDriverShareDraft);
    if(!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(fare)||fare<0||!Number.isFinite(driverShare)||driverShare<0||driverShare>100){setTaxiRateMessage('Enter valid non-negative rates and a driver share from 0 to 100%.');return;}
    setInflationBusy(true);setTaxiRateMessage('');
    const {error}=await supabase.rpc('admin_set_taxi_economy_v2',{p_daily_base:base,p_ride_fare:fare,p_driver_share_percent:driverShare});
    setInflationBusy(false);setTaxiRateMessage(error?error.message:'Taxi economy rates saved. Ride revenue is now split between the driver and company.');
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
  async function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;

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
      }else{
        setCash(v=>v+crime.reward);setRespect(v=>v+crime.respect);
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

  async function loadGeneralShopDashboard(){
    if(!session?.user?.id)return;
    const [{data:shops,error:shopError},{data:employees},{data:invites},{data:ownedUnits},{data:ownedProperties},{data:vehicles}]=await Promise.all([
      supabase.from('player_general_shops').select('*,unit:residential_units(unit_number,price)').order('created_at',{ascending:false}),
      supabase.from('player_general_shop_employees').select('*').order('invited_at',{ascending:false}),
      supabase.from('player_general_shop_employees').select('*,shop:player_general_shops(id,shop_name,owner_id)').eq('employee_id',session.user.id).eq('status','invited'),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use,building:residential_buildings(building_type,name)').eq('owner_id',session.user.id).eq('property_use','shop'),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',session.user.id),
      supabase.from('player_vehicles').select('id,make_model,plate,base_price').eq('owner_id',session.user.id).eq('status','available')
    ]);
    if(shopError){setNotice(shopError.message);return;}
    setGeneralShops(shops||[]);setGeneralShopEmployees(employees||[]);setGeneralShopInvites(invites||[]);setGeneralShopUnits(ownedUnits||[]);
    const mine=(shops||[]).filter(x=>x.owner_id===session.user.id);const ids=mine.map(x=>x.id);
    const [{data:pay},{data:ledger},{data:myPayments},{data:shopPayments}]=await Promise.all([
      ids.length?supabase.from('player_general_shop_payroll').select('*').in('shop_id',ids).order('payroll_date',{ascending:false}).limit(30):Promise.resolve({data:[]}),
      ids.length?supabase.from('player_general_shop_ledger').select('*').in('shop_id',ids).order('created_at',{ascending:false}).limit(50):Promise.resolve({data:[]}),
      supabase.from('player_general_shop_payments').select('*,shop:player_general_shops(shop_name)').eq('payee_id',session.user.id).order('payroll_date',{ascending:false}).limit(20),
      ids.length?supabase.from('player_general_shop_payments').select('*').in('shop_id',ids).order('payroll_date',{ascending:false}).limit(100):Promise.resolve({data:[]})
    ]);
    setGeneralShopPayroll(pay||[]);setGeneralShopLedger(ledger||[]);
    const paymentMap=new Map();[...(myPayments||[]),...(shopPayments||[])].forEach(p=>paymentMap.set(p.id,p));setGeneralShopPayments([...paymentMap.values()]);
    if(!generalShopSelected&&mine.length)setGeneralShopSelected(mine[0].id);
    setBankProperties(ownedProperties||[]);setBankVehicles(vehicles||[]);
  }
  async function createGeneralShop(){
    if(!generalShopUnitId||!generalShopName.trim())return;
    setGeneralShopBusy(true);const {data,error}=await supabase.rpc('register_general_shop_v1',{p_unit_id:generalShopUnitId,p_shop_name:generalShopName.trim(),p_shop_type:generalShopType});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopName('');setGeneralShopUnitId('');setGeneralShopSelected(data.shop_id);setNotice('Shop registered successfully.');await loadGeneralShopDashboard();
  }
  async function inviteGeneralShopEmployee(){
    if(!generalShopSelected||!generalShopEmployeeId.trim())return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('invite_general_shop_employee_v1',{p_shop_id:generalShopSelected,p_employee_id:generalShopEmployeeId.trim()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopEmployeeId('');setNotice('Invitation sent. Hiring fee: $300.');await loadGeneralShopDashboard();
  }
  async function respondGeneralShopInvite(inviteId,accept){
    setGeneralShopBusy(true);const {error}=await supabase.rpc('respond_general_shop_invite_v1',{p_invite_id:inviteId,p_accept:accept});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice(accept?'You joined the shop.':'Invitation declined.');await loadGeneralShopDashboard();
  }
  async function leaveGeneralShop(shopId){
    setGeneralShopBusy(true);const {error}=await supabase.rpc('leave_general_shop_v1',{p_shop_id:shopId});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice('You left the shop.');await loadGeneralShopDashboard();
  }
  async function fundGeneralShop(){
    const amount=Number(generalShopFundAmount);if(!generalShopSelected||!Number.isSafeInteger(amount)||amount<=0)return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('fund_general_shop_v1',{p_shop_id:generalShopSelected,p_amount:amount,p_request_id:crypto.randomUUID()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopFundAmount('');setNotice('Shop treasury funded.');await loadGeneralShopDashboard();
  }
  async function settleGeneralShopArrears(){
    if(!generalShopSelected)return;
    setGeneralShopBusy(true);
    const {data,error}=await supabase.rpc('settle_general_shop_arrears_v1',{p_shop_id:generalShopSelected,p_request_id:crypto.randomUUID()});
    setGeneralShopBusy(false);
    if(error){setNotice('Wage settlement failed: '+error.message);return;}
    setNotice('Wage arrears processed. Outstanding: '+Number(data?.outstanding_debt||0).toLocaleString('en-US')+' · Status: '+String(data?.shop_status||'unknown').toUpperCase());
    await loadGeneralShopDashboard();
    await loadBankDashboard();
  }
  async function requestGeneralShopLoan(){
    if(!generalShopSelected||!generalShopLoanAssetId)return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('request_general_shop_loan_v1',{p_shop_id:generalShopSelected,p_asset_type:generalShopLoanAssetType,p_asset_id:generalShopLoanAssetId,p_request_id:crypto.randomUUID()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Bank loan approved and transferred to shop treasury.');await loadGeneralShopDashboard();
  }
  async function loadGunShopDashboard(){
    if(!session?.user?.id)return;
    const [{data:catalog},{data:inventory},{data:employees},{data:office},{data:ledger}]=await Promise.all([
      supabase.from('gun_shop_catalog').select('*').eq('active',true).order('display_name'),
      supabase.from('gun_shop_inventory').select('*,catalog:gun_shop_catalog(*)').order('updated_at',{ascending:false}),
      supabase.from('gun_shop_employees').select('*').or('shop_owner.eq.'+session.user.id+',employee_id.eq.'+session.user.id).order('invited_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,created_at,metadata').eq('user_id',session.user.id).eq('reference_type','gun_shop_purchase').order('created_at',{ascending:false})
    ]);
    setGunCatalog(catalog||[]);setGunInventory(inventory||[]);setGunEmployees(employees||[]);setGunLedger(ledger||[]);const ownShop=office?.office_type==='gun_shop';const employeeShop=(employees||[]).find(e=>e.employee_id===session.user.id&&e.status==='active');setIsGunShop(ownShop||Boolean(employeeShop));setIsGunShopOwner(ownShop);setGunShopOwnerId(ownShop?session.user.id:(employeeShop?.shop_owner||''));
  }
  async function registerGunShop(){
    setGunBusy(true);const {error}=await supabase.rpc('register_gun_shop_v1');setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Gun shop registered. Ask city administration to seed approved catalogue stock.');await loadGunShopDashboard();
  }
  async function setGunShopPrice(){
    const price=Number(gunPriceDraft);if(!gunProductCodeDraft||!Number.isSafeInteger(price)||price<=0)return;
    setGunBusy(true);const {error}=await supabase.rpc('owner_set_gun_shop_price_v1',{p_product_code:gunProductCodeDraft,p_price:price});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Shop price updated.');await loadGunShopDashboard();
  }
  async function removeGunEmployee(employeeId){
    setGunBusy(true);const {error}=await supabase.rpc('remove_gun_shop_employee_v1',{p_employee_id:employeeId});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Employee access removed.');await loadGunShopDashboard();
  }
  async function inviteGunEmployee(){
    if(!gunEmployeeIdDraft.trim())return;setGunBusy(true);
    const {error}=await supabase.rpc('invite_gun_shop_employee_v1',{p_employee_id:gunEmployeeIdDraft.trim(),p_role:gunEmployeeRoleDraft});setGunBusy(false);
    if(error){setNotice(error.message);return;}setGunEmployeeIdDraft('');setNotice('Employee invitation sent.');await loadGunShopDashboard();
  }
  async function respondGunInvite(id,accept){
    setGunBusy(true);const {error}=await supabase.rpc('respond_gun_shop_employee_invite_v1',{p_invite_id:id,p_accept:accept});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice(accept?'Employee invitation accepted.':'Employee invitation declined.');await loadGunShopDashboard();
  }
  async function acceptGunInvite(id){return respondGunInvite(id,true);}
  async function leaveGunShop(){
    setGunBusy(true);const {error}=await supabase.rpc('leave_gun_shop_v1');setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('You left the gun shop.');await loadGunShopDashboard();
  }
  async function buyGunProduct(shopOwner=gunBuyShopDraft,productCode=gunBuyCodeDraft){
    const qty=Number(gunBuyQtyDraft);if(!shopOwner||!productCode||!Number.isInteger(qty)||qty<1)return;
    setGunBusy(true);const {data,error}=await supabase.rpc('buy_gun_shop_product_v1',{p_shop_owner:shopOwner,p_product_code:productCode,p_quantity:qty,p_request_id:crypto.randomUUID()});setGunBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.buyer_balance)))setCash(Number(data.buyer_balance));setNotice('Purchase complete. '+qty+' item(s) added to your inventory.');await loadGunShopDashboard();
  }
  async function adminSaveGunCatalog(){
    const min=Number(gunAdminMin),max=Number(gunAdminMax),reduction=Number(gunAdminReduction);
    if(!gunAdminCode.trim()||!gunAdminName.trim()||!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||!Number.isInteger(reduction))return;
    setGunBusy(true);const {error}=await supabase.rpc('admin_set_gun_shop_catalog_item_v1',{p_code:gunAdminCode.trim(),p_name:gunAdminName.trim(),p_min_price:min,p_max_price:max,p_criminal_only:gunAdminCriminal,p_mission_reduction_seconds:reduction});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Gun shop catalogue item saved.');await loadGunShopDashboard();await loadAdminBusinessCatalogs();
  }

  async function loadAdminBusinessCatalogs(){
    setAdminCatalogBusy(true);
    const {data,error}=await supabase.rpc('admin_get_business_catalogs_v1');
    setAdminCatalogBusy(false);
    if(error){setNotice('Could not load business catalogs: '+error.message);return;}
    setAdminCatalogCars(data?.cars||[]);setAdminCatalogGuns(data?.guns||[]);
  }
  async function adminSaveCarCatalogItem(){
    const price=Number(adminCarPrice);
    if(!adminCarId.trim()||!adminCarBrand.trim()||!adminCarModel.trim()||!Number.isSafeInteger(price)||price<=0)return;
    setAdminCatalogBusy(true);
    const {error}=await supabase.rpc('admin_upsert_car_dealer_catalog_item_v1',{
      p_id:adminCarId.trim(),p_brand:adminCarBrand.trim(),p_model:adminCarModel.trim(),
      p_category:adminCarCategory,p_purchase_price:price,p_active:true
    });
    setAdminCatalogBusy(false);
    if(error){setNotice('Vehicle catalog save failed: '+error.message);return;}
    setNotice('Vehicle catalog item saved.');
    setAdminCarId('');setAdminCarBrand('');setAdminCarModel('');setAdminCarPrice('');
    await loadAdminBusinessCatalogs();await loadCarDealerDashboard();
  }
  async function adminToggleCatalogItem(kind,item){
    setAdminCatalogBusy(true);
    const {error}=kind==='car'
      ?await supabase.rpc('admin_set_car_dealer_catalog_active_v1',{p_id:item.id,p_active:!item.active})
      :await supabase.rpc('admin_set_gun_shop_catalog_active_v1',{p_product_code:item.product_code,p_active:!item.active});
    setAdminCatalogBusy(false);
    if(error){setNotice('Catalog update failed: '+error.message);return;}
    setNotice('Catalog status updated.');
    await loadAdminBusinessCatalogs();await loadCarDealerDashboard();await loadGunShopDashboard();
  }
  async function adminGrantGunStock(){
    const qty=Number(gunAdminStockQty);if(!gunAdminStockOwner.trim()||!gunAdminStockCode||!Number.isInteger(qty)||qty<0)return;
    setGunBusy(true);const {error}=await supabase.rpc('admin_grant_gun_shop_stock_v1',{p_shop_owner:gunAdminStockOwner.trim(),p_product_code:gunAdminStockCode,p_stock:qty});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Shop inventory stock updated.');await loadGunShopDashboard();
  }

  async function loadLegalDashboard(){
    if(!session?.user?.id)return;
    const [{data:cases},{data:progress},{data:office},{data:requests},{data:appointment},{data:judges},{data:ledger}]=await Promise.all([
      supabase.from('legal_cases').select('*').order('created_at',{ascending:false}),
      supabase.from('player_lawyer_progress').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle(),
      supabase.from('judge_appointment_requests').select('*').order('requested_at',{ascending:false}),
      supabase.from('player_judicial_appointments').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('player_judicial_appointments').select('*').eq('status','active'),
      supabase.from('wallet_transactions').select('amount,metadata,reference_type').eq('user_id',session.user.id).eq('reference_type','legal_case')
    ]);
    setLegalCases(cases||[]);setLawyerProgress(progress||null);setIsLawyer(office?.office_type==='lawyer');setJudgeRequests(requests||[]);setJudgeAppointment(appointment||null);setIsJudge(appointment?.status==='active');setActiveJudges(judges||[]);setLegalLedger(ledger||[]);
  }
  async function registerLawyer(){
    setLegalBusy(true);const {error}=await supabase.rpc('register_lawyer_v1');setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Lawyer practice activated. You can now review eligible complaints.');await loadLegalDashboard();
  }
  async function fileLegalComplaint(){
    const amount=Number(legalClaimAmount);
    if(!legalDefendantId.trim()||!Number.isSafeInteger(amount)||amount<=0||legalSummary.trim().length<10)return;
    setLegalBusy(true);
    const {error}=await supabase.rpc('file_legal_complaint_v1',{p_defendant_id:legalDefendantId.trim(),p_claim_amount:amount,p_summary:legalSummary.trim(),p_request_id:crypto.randomUUID()});
    setLegalBusy(false);
    if(error){setNotice(error.message);return;}
    setLegalDefendantId('');setLegalClaimAmount('');setLegalSummary('');setNotice('Complaint filed and added to the case register.');await loadLegalDashboard();
  }
  async function acceptLegalCase(caseId){
    setLegalBusy(true);const {error}=await supabase.rpc('accept_lawyer_case_v1',{p_case_id:caseId});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Case accepted under the 30% success-fee contract.');await loadLegalDashboard();
  }
  async function submitJudgeRequest(){
    setLegalBusy(true);const {error}=await supabase.rpc('submit_judge_appointment_request_v1');setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Judge appointment request submitted for root-admin review.');await loadLegalDashboard();
  }
  async function reviewJudgeRequest(id,approve){
    setLegalBusy(true);const {error}=await supabase.rpc('admin_review_judge_appointment_v1',{p_request_id:id,p_approve:approve,p_note:''});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice(approve?'Judge appointment approved; lawyer practice suspended.':'Judge appointment request rejected.');await loadLegalDashboard();
  }
  async function revokeJudge(userId){
    setLegalBusy(true);const {error}=await supabase.rpc('admin_revoke_judicial_appointment_v1',{p_user_id:userId,p_note:'Administrative review'});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Judicial appointment revoked.');await loadLegalDashboard();
  }

  async function decideLegalCase(caseId,approved){
    const amount=approved?Number(legalAwardDrafts[caseId]||0):0;
    if(approved&&(!Number.isSafeInteger(amount)||amount<=0))return;
    setLegalBusy(true);const {error}=await supabase.rpc('admin_decide_legal_case_v1',{p_case_id:caseId,p_award_amount:amount,p_approve:approved});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice(approved?'Ruling recorded and award distributed atomically.':'Complaint rejected and closed.');await loadLegalDashboard();
  }

  async function loadRealEstateDashboard(){
    if(!session?.user?.id)return;
    const userId=session.user.id;
    const [unitsResult,agentsResult,listingsResult,officeResult,ledgerResult]=await Promise.all([
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',userId).order('unit_number').limit(200),
      supabase.from('player_commercial_offices').select('user_id,unit_id').eq('office_type','real_estate').eq('status','active').limit(200),
      supabase.from('real_estate_mandates').select('*,unit:residential_units(id,unit_number,floor_number,building_id,property_use,owner_id,price,building:residential_buildings(name,neighborhood,building_type))').order('created_at',{ascending:false}).limit(200),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',userId).eq('status','active').maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,reference_id,metadata,created_at,idempotency_key').eq('user_id',userId).eq('reference_type','real_estate_mandate').order('created_at',{ascending:false}).limit(200)
    ]);
    const loadError=[unitsResult,agentsResult,listingsResult,officeResult,ledgerResult].find(result=>result.error)?.error;
    if(loadError){setNotice('Could not load real-estate data: '+loadError.message);return;}
    setRealEstateUnits(unitsResult.data||[]);
    setRealEstateAgents(agentsResult.data||[]);
    setRealEstateListings(listingsResult.data||[]);
    setRealEstateMyAgency(officeResult.data?.office_type==='real_estate');
    setRealEstateLedger(ledgerResult.data||[]);
  }
  async function registerRealEstateAgency(){
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('register_real_estate_agent_v1');
    setRealEstateBusy(false);
    if(error){setNotice('Agency registration failed: '+error.message);return;}
    setNotice('Your commercial office is now registered as a real-estate agency.');
    await loadRealEstateDashboard();
  }
  async function grantRealEstateMandate(){
    const askingPrice=Number(realEstatePrice);
    if(!realEstateUnitId||!realEstateAgentId||!Number.isSafeInteger(askingPrice)||askingPrice<=0)return;
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('grant_real_estate_mandate_v1',{
      p_unit_id:realEstateUnitId,p_agent_id:realEstateAgentId,
      p_asking_price:askingPrice,p_request_id:crypto.randomUUID()
    });
    setRealEstateBusy(false);
    if(error){setNotice('Property mandate failed: '+error.message);return;}
    setRealEstateUnitId('');setRealEstateAgentId('');setRealEstatePrice('');
    setNotice('Exclusive sale mandate published to the city property market.');
    await loadRealEstateDashboard();
  }
  async function revokeRealEstateMandate(mandateId){
    if(!mandateId||realEstateBusy)return;
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('revoke_real_estate_mandate_v1',{p_mandate_id:mandateId});
    setRealEstateBusy(false);
    if(error){setNotice('Mandate cancellation failed: '+error.message);return;}
    setNotice('Property mandate revoked. The property remains in your ownership.');
    await loadRealEstateDashboard();
  }
  async function buyRealEstateListing(mandateId){
    if(!mandateId||realEstateBusy)return;
    setRealEstateBusy(true);
    const {data,error}=await supabase.rpc('buy_real_estate_listing_v1',{
      p_mandate_id:mandateId,p_request_id:crypto.randomUUID()
    });
    setRealEstateBusy(false);
    if(error){setNotice('Property purchase failed: '+error.message);await loadRealEstateDashboard();return;}
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Property purchased successfully. Ownership and the seller/agency payments have been updated.');
    await loadRealEstateDashboard();
  }
  async function loadTaxiDashboard(){
    if(!session?.user?.id)return;
    const userId=session.user.id;
    const [vehiclesResult,fleetResult,officeResult,contractsResult,companiesResult,ridesResult,driversResult,ledgerResult,registrationResult]=await Promise.all([
      supabase.from('player_vehicles').select('*').eq('owner_id',userId).order('created_at',{ascending:false}),
      supabase.from('taxi_fleet').select('*,vehicle:player_vehicles(*)').eq('company_id',userId).order('added_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status,company_name').eq('user_id',userId).eq('status','active').maybeSingle(),
      supabase.from('taxi_rental_contracts').select('*,vehicle:player_vehicles(*)').or('vehicle_owner_id.eq.'+userId+',taxi_company_id.eq.'+userId).order('created_at',{ascending:false}).limit(100),
      supabase.from('player_commercial_offices').select('user_id').eq('office_type','taxi').eq('status','active'),
      supabase.from('taxi_ride_dispatch').select('*').or('company_id.eq.'+userId+',passenger_id.eq.'+userId+',driver_id.eq.'+userId).order('requested_at',{ascending:false}).limit(200),
      supabase.from('taxi_company_drivers').select('*').or('company_id.eq.'+userId+',driver_id.eq.'+userId).order('created_at',{ascending:false}).limit(100),
      supabase.from('wallet_transactions').select('amount,transaction_type,reference_type,created_at,metadata,idempotency_key').eq('user_id',userId).in('reference_type',['taxi_ride','taxi_daily_base','taxi_rental']).order('created_at',{ascending:false}).limit(200),
      supabase.rpc('get_taxi_registration_status_v1')
    ]);
    const loadError=[vehiclesResult,fleetResult,officeResult,contractsResult,companiesResult,ridesResult,driversResult,ledgerResult,registrationResult].find(result=>result.error)?.error;
    if(loadError){setNotice('Could not load taxi company data: '+loadError.message);return;}
    const vehicles=vehiclesResult.data||[],fleet=fleetResult.data||[],office=officeResult.data;
    setTaxiRegistrationStatus(registrationResult.data||null);
    if(office?.company_name)setTaxiCompanyName(office.company_name);
    const contracts=contractsResult.data||[],companies=companiesResult.data||[],rides=ridesResult.data||[],drivers=driversResult.data||[],ledger=ledgerResult.data||[];
    setTaxiVehicles(vehicles);setTaxiFleet(fleet);setTaxiCompany(office?.office_type==='taxi');setTaxiContracts(contracts);setTaxiCompanies(companies);setTaxiRideRows(rides);
    setTaxiDrivers(drivers.filter(d=>d.company_id===userId&&d.status==='active'));
    setTaxiPendingDrivers(drivers.filter(d=>d.company_id===userId&&d.status==='invited'));
    setTaxiDriverMembership(drivers.filter(d=>d.driver_id===userId&&d.status==='active'));
    setTaxiDriverInvites(drivers.filter(d=>d.driver_id===userId&&d.status==='invited'));
    setTaxiLedger(ledger);
  }
  async function loadBankDashboard(){
    if(!session?.user?.id)return;
    const [{data:debts},{data:loans},{data:collateral},{data:properties},{data:vehicles},{data:settings},{data:treasury},{data:transactions,error:transactionsError},{data:businessSummary,error:businessSummaryError}]=await Promise.all([
      supabase.from('profession_debts').select('*').eq('user_id',session.user.id).order('updated_at',{ascending:false}),
      supabase.from('bank_loans').select('*').eq('borrower_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('bank_loan_collateral').select('*').eq('owner_id',session.user.id).order('pledged_at',{ascending:false}),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',session.user.id).order('unit_number'),
      supabase.from('player_vehicles').select('id,make_model,plate,base_price,status').eq('owner_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('bank_economy_settings').select('*').eq('singleton',true).maybeSingle(),
      isCityAdmin?supabase.from('bank_treasury').select('*').eq('singleton',true).maybeSingle():Promise.resolve({data:null}),
      supabase.from('wallet_transactions').select('id,transaction_type,amount,balance_after,reference_type,reference_id,metadata,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(100),
      supabase.from('player_business_economy_summary_v1').select('*').order('reference_type').order('transaction_type')
    ]);
    if(transactionsError||businessSummaryError){setNotice('Could not load central economy report: '+(transactionsError||businessSummaryError).message);return;}
    setBankTransactions(transactions||[]);setBankBusinessSummary(businessSummary||[]);
    setBankDebts((debts||[]).filter(d=>!String(d.profession||'').startsWith('shop:')));setBankLoans(loans||[]);setBankCollateral(collateral||[]);setBankProperties(properties||[]);setBankVehicles(vehicles||[]);setBankSettings(settings||null);setBankTreasury(treasury||null);
    if(isCityAdmin){
      const [{data:allLoans},{data:allDebts},{data:ownedAssets},{data:allVehicles}]=await Promise.all([
        supabase.from('bank_loans').select('*').order('created_at',{ascending:false}).limit(100),
        supabase.from('profession_debts').select('*').order('updated_at',{ascending:false}).limit(100),
        supabase.from('bank_owned_assets').select('*').order('acquired_at',{ascending:false}).limit(100),
        supabase.from('player_vehicles').select('id,make_model,plate,base_price').order('created_at',{ascending:false}).limit(200)
      ]);
      setBankAdminLoans(allLoans||[]);setBankAdminDebts(allDebts||[]);setBankOwnedAssets(ownedAssets||[]);setBankAdminVehicles(allVehicles||[]);
    }
  }
  async function requestBankLoan(){
    if(!bankProfession||!bankAssetId)return;
    setBankBusy(true);
    const {data,error}=await supabase.rpc('request_profession_loan_v1',{p_profession:bankProfession,p_asset_type:bankAssetType,p_asset_id:bankAssetId,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Bank loan issued: $'+Number(data.principal||0).toLocaleString('en-US')+' · repayment due in '+data.due_days+' days.');
    setBankAssetId('');await loadBankDashboard();
  }
  async function settleBankDebt(profession){
    setBankBusy(true);
    const {data,error}=await supabase.rpc('settle_profession_debt_v1',{p_profession:profession,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Debt settled: $'+Number(data.total_paid||0).toLocaleString('en-US')+' including fee.');await loadBankDashboard();
  }
  async function repayBankLoan(loanId){
    setBankBusy(true);
    const {data,error}=await supabase.rpc('repay_bank_loan_v1',{p_loan_id:loanId,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Loan repaid. Collateral has been released.');await loadBankDashboard();
  }
  async function adminSetBankVehiclePrice(){
    const price=Number(bankVehiclePrice);
    if(!bankVehiclePriceId||!Number.isSafeInteger(price)||price<=0)return;
    setBankBusy(true);
    const {error}=await supabase.rpc('admin_set_vehicle_base_price_v1',{p_vehicle_id:bankVehiclePriceId,p_base_price:price});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Vehicle base price updated.');setBankVehiclePrice('');setBankVehiclePriceId('');await loadBankDashboard();
  }
  async function adminAddProfessionDebt(){
    const amount=Number(bankDebtAmount);
    if(!bankDebtUserId.trim()||!bankProfession||!Number.isSafeInteger(amount)||amount<=0)return;
    setBankBusy(true);
    const {error}=await supabase.rpc('admin_record_profession_debt_v1',{p_user_id:bankDebtUserId.trim(),p_profession:bankProfession,p_amount:amount,p_creditor_id:null,p_reference_type:'admin_adjustment',p_reference_id:crypto.randomUUID(),p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Profession debt recorded.');setBankDebtAmount('');await loadBankDashboard();
  }
  async function registerTaxiCompany(){
    if(!taxiCompanyName.trim()||!taxiTermsAccepted)return;
    setTaxiBusy(true);
    const {data,error}=await supabase.rpc('register_taxi_company_wallet_v2',{
      p_company_name:taxiCompanyName.trim(),p_request_id:crypto.randomUUID(),p_accept_terms:taxiTermsAccepted
    });
    setTaxiBusy(false);
    if(error){
      const code=String(error.message||'').match(/[A-Z_]{4,}/)?.[0]||'';
      const messages={
        TAXI_STRUCTURE_UNIT_REQUIRED:'You need to own an eligible commercial unit first.',
        MINIMUM_FIVE_OWNED_VEHICLES_REQUIRED:'At least five available vehicles must be registered to your property.',
        DRIVING_LICENSE_REQUIRED:'A valid driving licence is required.',
        INSUFFICIENT_FUNDS:'Your wallet balance is not enough for the $1,000 licence fee.',
        TERMS_NOT_ACCEPTED:'Please accept the conditions before continuing.',
        INVALID_COMPANY_NAME:'Company name must contain 2 to 40 characters.'
      };
      setNotice(messages[code]||error.message);await loadTaxiDashboard();return;
    }
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setTaxiCompanyName(data?.company_name||taxiCompanyName);
    setTaxiTermsAccepted(false);
    setNotice('Taxi company registered successfully. The $1,000 licence fee has been paid.');
    await loadTaxiDashboard();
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
  async function inviteTaxiDriver(){
    if(!taxiDriverDraft.trim())return;
    setTaxiBusy(true);const {error}=await supabase.rpc('invite_taxi_driver_v1',{p_driver_id:taxiDriverDraft.trim()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setTaxiDriverDraft('');setNotice('Driver invitation sent.');await loadTaxiDashboard();
  }
  async function acceptTaxiDriverInvite(id){
    setTaxiBusy(true);const {error}=await supabase.rpc('accept_taxi_driver_invite_v1',{p_invite_id:id});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Taxi driver invitation accepted.');await loadTaxiDashboard();
  }

  async function requestTaxiRide(){
    if(!taxiSelectedCompany||!taxiPickup.trim()||!taxiDestination.trim())return;
    setTaxiBusy(true);
    const {error}=await supabase.rpc('request_taxi_ride_v1',{p_company_id:taxiSelectedCompany,p_pickup:taxiPickup.trim(),p_destination:taxiDestination.trim(),p_request_id:crypto.randomUUID()});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setTaxiPickup('');setTaxiDestination('');setNotice('Taxi request sent. The company will assign an available vehicle.');await loadTaxiDashboard();
  }
  async function acceptTaxiRide(rideId,vehicleId,driverId){
    setTaxiBusy(true);const {error}=await supabase.rpc('accept_taxi_ride_v1',{p_ride_id:rideId,p_vehicle_id:vehicleId,p_driver_id:driverId});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Ride accepted. Complete it after the required trip duration.');await loadTaxiDashboard();
  }
  async function completeTaxiRide(rideId){
    setTaxiBusy(true);
    const {data,error}=await supabase.rpc('complete_taxi_ride_v1',{p_ride_id:rideId});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Ride completed. Fare received: $'+Number(data.fare||0).toLocaleString('en-US'));
    await loadTaxiDashboard();
  }
  async function claimTaxiBase(){
    setTaxiBusy(true);const {data,error}=await supabase.rpc('claim_taxi_daily_base_v1',{p_request_id:crypto.randomUUID()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Daily taxi base revenue claimed: $' + Number(data.amount || 0).toLocaleString('en-US'));
  }

  async function loadVehicleMarket(){
    if(!session?.user?.id)return;
    const [listings,vehicles]=await Promise.all([
      supabase.from('player_vehicle_market_listings').select('*').eq('status','active').order('created_at',{ascending:false}).limit(100),
      supabase.from('player_vehicles').select('id,make_model,plate,condition_percent,base_price,status').eq('owner_id',session.user.id).eq('status','available').order('created_at',{ascending:false})
    ]);
    if(listings.error||vehicles.error){setNotice('Vehicle market could not load: '+(listings.error||vehicles.error).message);return;}
    setVehicleMarketListings(listings.data||[]);setMyMarketVehicles(vehicles.data||[]);
  }
  async function listMyVehicle(vehicle){
    const price=Number(vehicleMarketPrice[vehicle.id]);
    if(!Number.isSafeInteger(price)||price<=0){setNotice('Enter a valid asking price.');return;}
    setVehicleMarketBusy(true);
    const {error}=await supabase.rpc('list_player_vehicle_v1',{p_vehicle_id:vehicle.id,p_asking_price:price});
    setVehicleMarketBusy(false);
    if(error){setNotice('Vehicle listing failed: '+error.message);return;}
    setNotice(vehicle.make_model+' listed for $'+price.toLocaleString('en-US')+'.');
    await loadVehicleMarket();
  }
  async function buyMarketVehicle(listing){
    setVehicleMarketBusy(true);
    const {data,error}=await supabase.rpc('buy_player_vehicle_listing_v1',{p_listing_id:listing.id,p_request_id:crypto.randomUUID()});
    setVehicleMarketBusy(false);
    if(error){setNotice('Vehicle purchase failed: '+error.message);return;}
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
    setNotice(listing.make_model+' purchased and transferred to your garage.');
    await loadVehicleMarket();
  }
  async function cancelMarketListing(listing){
    setVehicleMarketBusy(true);
    const {error}=await supabase.rpc('cancel_player_vehicle_listing_v1',{p_listing_id:listing.id});
    setVehicleMarketBusy(false);
    if(error){setNotice('Listing cancellation failed: '+error.message);return;}
    setNotice('Vehicle listing cancelled.');
    await loadVehicleMarket();
  }
  async function loadCarDealerDashboard(){
    if(!session?.user?.id)return;
    const [catalog,inventory,account,ledger]=await Promise.all([
      supabase.from('car_dealer_catalog').select('*').eq('active',true).order('purchase_price'),
      supabase.from('car_dealer_inventory').select('*').eq('owner_id',session.user.id).order('purchased_at',{ascending:false}),
      supabase.from('car_dealer_accounts').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,created_at,metadata,reference_type').eq('user_id',session.user.id).in('reference_type',['car_dealer_catalog','car_dealer_inventory']).order('created_at',{ascending:false}).limit(100)
    ]);
    if(catalog.error||inventory.error||account.error||ledger.error){setNotice('Could not load showroom: '+(catalog.error||inventory.error||account.error||ledger.error).message);return;}
    setDealerCatalog(catalog.data||[]);setDealerInventory(inventory.data||[]);setDealerAccount(account.data||null);setDealerLedger(ledger.data||[]);
  }
  async function buyDealerCar(car,source){
    setDealerBusy(true);
    const {data,error}=await supabase.rpc('car_dealer_purchase_v1',{p_catalog_id:car.id,p_source:'wallet',p_request_id:crypto.randomUUID()});
    setDealerBusy(false);
    if(error){setNotice('Vehicle purchase failed: '+error.message);return;}
    setNotice(car.brand+' '+car.model+' added to your showroom. Sale price: $'+Number(data.sale_price).toLocaleString('en-US'));
    await loadCarDealerDashboard();
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
  }
  async function sellDealerCar(car){
    setDealerBusy(true);
    const {data,error}=await supabase.rpc('car_dealer_sell_v1',{p_inventory_id:car.id,p_request_id:crypto.randomUUID()});
    setDealerBusy(false);
    if(error){setNotice('Vehicle sale failed: '+error.message);return;}
    setNotice('Vehicle sold. $'+Number(data.sale_price).toLocaleString('en-US')+' deposited · Profit $'+Number(data.profit).toLocaleString('en-US'));
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
    await loadCarDealerDashboard();
  }
  async function startCrime(crime){
    if(activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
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

    <nav className="tabs game-nav">{[['city','🏠','CITY'],['empire','🏛️','EMPIRE'],['market','🏘️','HOUSING'],['territory','🚩','TERRITORY'],['family','♟️','FAMILY'],['wars','⚔️','WARS'],['rankings','🏆','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span><small>{label}</small></button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="mf-game-hud">
          <div className="mf-profile-hud-card">
            <button type="button" className="mf-player-card profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile">
              <span className="mf-player-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</span>
              <span className="mf-player-info"><b>{profile?.username||'PLAYER'}</b><small>{networkFamily?.name||profile?.family_name||'INDEPENDENT'} · DON</small><span className="mf-level-line"><strong>PROGRESS</strong><i><em style={{width:storyObjective.progress+'%'}}/></i><small>{storyObjective.progress}%</small></span></span>
            </button>
            <button className="mf-profile-settings" aria-label="Settings" title="Settings" onClick={()=>{setProfileTab('profile');setProfileMessage('');setProfileOpen(true);}}>⚙</button>
          </div>
          <div className="mf-resource-bar">
            <div className="mf-resource cash"><span className="mf-resource-icon">💵</span><span><small>CASH</small><b>$ {cash.toLocaleString('en-US')}</b></span><button aria-label="Cash options" onClick={()=>setTab('market')}>+</button></div>
            <div className="mf-resource respect"><span className="mf-resource-icon">⭐</span><span><small>RESPECT</small><b>{respect.toLocaleString('en-US')}</b></span><button aria-label="Respect options" onClick={()=>setTab('family')}>+</button></div>
            <div className="mf-resource power"><span className="mf-resource-icon">⚡</span><span><small>POWER</small><b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><button aria-label="Power options" onClick={()=>setTab('empire')}>+</button></div>
            <div className="mf-resource income"><span className="mf-resource-icon">📈</span><span><small>INCOME / H</small><b>$ {incomePerHour.toLocaleString('en-US')}</b></span><button aria-label="Income options" onClick={()=>setTab('empire')}>+</button></div>
          </div>
          <div className="mf-hud-actions">
            <button aria-label="Feedback and chat" title="Feedback / Chat" onClick={()=>setChatOpen(true)}>✉</button>
            <button className="mf-ranking-shortcut" onClick={()=>setTab('rankings')} aria-label="Player rankings" title="Player rankings">🏆</button>
          </div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">{selectedResidentialBuilding.building_type==='commercial'?'COMMERCIAL PROPERTY MARKET':'RESIDENTIAL PROPERTY MARKET'}</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>{selectedResidentialBuilding.building_type==='commercial'?'SHOPS':'APARTMENTS'}</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>{unit.property_use==='shop'?'SHOP':'UNIT'} {String(unit.unit_number).padStart(2,'0')}</b><small>{unit.property_use==='shop'?'COMMERCIAL SPACE': 'FLOOR '+unit.floor_number+' · APT '+unit.unit_in_floor}</small>{(unit.property_use==='commercial'||unit.property_use==='shop'||unit.business_label)&&<small className="commercial-use-tag">{unit.business_label||'COMMERCIAL SPACE'}{unit.business_label?' · REGISTERED':' · AVAILABLE FOR BUSINESS'}</small>}</div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{selectedResidentialBuilding.building_type!=='commercial'&&unit.property_use==='residential'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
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
      <p className="eyebrow">CITY PROPERTY EXCHANGE</p><h2>Property Market</h2>
      <p className="muted">Buy residential apartments and vacant commercial shop buildings. Each property can have only one owner and is visible to every player on the shared city map.</p>
      <h3 className="market-section-heading">RESIDENTIAL APARTMENTS · $10,000–$100,000</h3>
      <div className="market-grid residential-market-grid">{residentialBuildings.filter(building=>building.building_type!=='commercial').map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW APARTMENTS ↗</button></article>)}</div>
      <h3 className="market-section-heading">COMMERCIAL SHOP BUILDINGS · $20,000–$50,000</h3>
      <div className="market-grid residential-market-grid">{residentialBuildings.filter(building=>building.building_type==='commercial').map(building=><article className="market-card residential-market-card commercial-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">▣</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">Vacant shop · Ready for purchase</p><div className="detail-row"><span>Shop purchase price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW SHOP & BUY ↗</button></article>)}</div>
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
              <p className="inflation-preview">Configure daily base income per active taxi, the fare for each completed ride, and the share paid to the assigned driver. The remaining fare goes to the company.</p>
              <div className="inflation-config-grid"><label>DAILY BASE / TAXI<input type="number" min="0" step="1" value={taxiDailyBaseDraft} onChange={e=>setTaxiDailyBaseDraft(e.target.value)} placeholder="Not configured"/></label><label>FARE / COMPLETED RIDE<input type="number" min="0" step="1" value={taxiRideFareDraft} onChange={e=>setTaxiRideFareDraft(e.target.value)} placeholder="Not configured"/></label><label>DRIVER SHARE (%)<input type="number" min="0" max="100" step="0.1" value={taxiDriverShareDraft} onChange={e=>setTaxiDriverShareDraft(e.target.value)} placeholder="Not configured"/></label></div>
              <p className="inflation-preview">Each completed ride pays this percentage to the assigned driver; the remaining amount goes to the taxi company. The owner can also drive and receive the full fare.</p>
              <button className="gold-button" disabled={inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''||taxiDriverShareDraft.trim()===''} onClick={saveTaxiRates}>{inflationBusy?'SAVING…':'SAVE TAXI RATES'}</button>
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


    <button type="button" aria-label="مدیریت" onClick={()=>setManagementOpen(true)} style={{position:'fixed',left:16,bottom:78,zIndex:70,width:62,height:62,borderRadius:17,border:'1px solid rgba(255,255,255,.34)',background:'linear-gradient(145deg,rgba(255,255,255,.24),rgba(255,255,255,.07))',backdropFilter:'blur(18px)',WebkitBackdropFilter:'blur(18px)',boxShadow:'0 8px 28px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.3)',color:'#f4e8cb',display:'grid',placeItems:'center',gap:0}}>
      <span style={{fontSize:23,lineHeight:1}}>⚙</span><small style={{fontSize:10,fontWeight:800}}>مدیریت</small>
    </button>
    {managementOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setManagementOpen(false);}}>
      <section className="mf-profile-modal" style={{maxWidth:520}}>
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · CONTROL</p><h2>مدیریت</h2></div><button onClick={()=>setManagementOpen(false)} aria-label="Close management">×</button></header>
        <div style={{padding:16}}>
          <button type="button" onClick={()=>{setMyJobsOpen(true);setManagementOpen(false);}} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:'16px 18px',borderRadius:14,border:'1px solid rgba(212,175,92,.35)',background:'linear-gradient(135deg,rgba(255,255,255,.13),rgba(255,255,255,.035))',color:'inherit',textAlign:'right',fontSize:16,fontWeight:800}}>
            <span style={{fontSize:24}}>▤</span><span>شغل من</span><span style={{marginInlineStart:'auto',opacity:.65}}>←</span>
          </button>
        </div>
      </section>
    </div>}
    {myJobsOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setMyJobsOpen(false);}}>
      <GovernmentJobsPanel onClose={()=>setMyJobsOpen(false)} />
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
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+money(data?.fee||selectedBusiness.fee)+' از کیف پول کسر شد؛ سرمایه اولیه کسر نشده است.');
    setMessageError(false);setBusinessName('');setUnitId('');await loadRequirements();
  };
  return <div style={{padding:'4px 0 12px'}}>
    <p style={{fontSize:13,opacity:.72,margin:'0 0 12px'}}>نوع کسب‌وکار را انتخاب کن تا شرایط و فرم ثبت آن نمایش داده شود.</p>
    <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8}}>
      {choices.map(item=><button key={item.id} type="button" onClick={()=>{setKind(item.id);setMessage('');setUnitId('');}} aria-pressed={kind===item.id} style={{minWidth:0,padding:7,borderRadius:12,border:kind===item.id?'2px solid #d4b36c':'1px solid rgba(255,255,255,.14)',background:kind===item.id?'rgba(201,164,92,.13)':'rgba(255,255,255,.045)',color:'inherit',textAlign:'center'}}>
        <StorefrontArt kind={item.art}/><strong style={{display:'block',fontSize:11,marginTop:7,lineHeight:1.5}}>{item.title}</strong>
      </button>)}
    </div>
    <div style={{marginTop:14,padding:13,borderRadius:13,border:'1px solid rgba(212,175,92,.3)',background:'rgba(255,255,255,.035)'}}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:12}}><div style={{width:48,flexShrink:0}}><StorefrontArt kind={selectedBusiness.art}/></div><div><strong>{selectedBusiness.title}</strong><div style={{fontSize:11,opacity:.65}}>فرم درخواست و ثبت کسب‌وکار</div></div></div>
      <label style={{display:'block',fontSize:12,marginBottom:5}}>نام {kind==='general_shop'?'فروشگاه':kind==='gun_shop'?'گان شاپ':'نمایشگاه خودرو'}</label>
      <input value={businessName} onChange={e=>setBusinessName(e.target.value)} maxLength={40} placeholder="نام کسب‌وکار را وارد کن" style={{width:'100%',boxSizing:'border-box',padding:11,borderRadius:9,border:'1px solid rgba(255,255,255,.17)',background:'rgba(0,0,0,.2)',color:'inherit',marginBottom:11}}/>
      {kind==='general_shop'&&<><label style={{display:'block',fontSize:12,marginBottom:5}}>حوزه فروش</label><select value={shopType} onChange={e=>setShopType(e.target.value)} style={{width:'100%',padding:11,borderRadius:9,background:'#202a2e',color:'#fff',border:'1px solid rgba(255,255,255,.17)',marginBottom:11}}><option value="jewelry">جواهرات</option><option value="mobile">موبایل‌فروشی</option><option value="auto_accessories">لوازم خودرو</option><option value="grocery">هایپرمارکت</option></select></>}
      <label style={{display:'block',fontSize:12,marginBottom:5}}>واحد تجاری متعلق به شما</label>
      <select value={unitId} onChange={e=>setUnitId(e.target.value)} disabled={loading||!units.length} style={{width:'100%',padding:11,borderRadius:9,background:'#202a2e',color:'#fff',border:'1px solid rgba(255,255,255,.17)'}}>
        <option value="">{loading?'در حال استعلام املاک...':units.length?'انتخاب واحد خالی شاپ':'واحد خالی واجد شرایط در املاک پیدا نشد'}</option>
        {units.map(u=><option key={u.id} value={u.id}>{u.building?.name||'ساختمان تجاری'} · واحد {u.unit_number} · طبقه {u.floor_number}</option>)}
      </select>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginTop:12}}>
        <div style={{padding:10,borderRadius:9,background:'rgba(255,255,255,.045)'}}><small style={{opacity:.65}}>هزینه مجوز</small><strong style={{display:'block',color:'#e4c47d'}}$\{money(selectedBusiness.fee)}</strong><small style={{fontSize:10,opacity:.6}}>فقط هنگام تأیید کسر می‌شود</small></div>
        <div style={{padding:10,borderRadius:9,background:'rgba(255,255,255,.045)'}}><small style={{opacity:.65}}>سرمایه موردنیاز</small><strong style={{display:'block'}}$\{money(selectedBusiness.capital)}</strong><small style={{fontSize:10,opacity:.6}}>فقط استعلام؛ بدون کسر</small></div>
      </div>
      <div style={{marginTop:9,fontSize:12,display:'flex',justifyContent:'space-between',gap:8}}><span>موجودی کیف پول</span><b>{walletBalance===null?'در حال استعلام...':'
  const jobs=[
    {id:'hospital',name:'بیمارستان',salary:800,degree:'پرستاری',icon:'✚',tone:'#3d9f91',desc:'خدمات درمانی و مراقبت از شهروندان'},
    {id:'police',name:'کارمند پلیس',salary:800,degree:'افسری',icon:'★',tone:'#5b83bd',desc:'حفظ امنیت و اجرای قانون در شهر'},
    {id:'municipality',name:'کارمند شهرداری',salary:900,degree:'مدیریت',icon:'🏛',tone:'#b68b4b',desc:'مدیریت خدمات و امور شهری'},
    {id:'bank',name:'کارمند بانک',salary:700,degree:'مدیریت',icon:'▥',tone:'#8b79bd',desc:'ارائه خدمات مالی و بانکی'}
  ];
  const [selected,setSelected]=useState(()=>{try{return localStorage.getItem('mf-government-job')||'';}catch{return '';}});
  const [accepted,setAccepted]=useState(false);
  const [notice,setNotice]=useState('');
  const [saved,setSaved]=useState(false);
  useEffect(()=>{try{setSaved(Boolean(localStorage.getItem('mf-government-job')));}catch{}},[]);
  const confirm=()=>{
    if(!selected){setNotice('ابتدا یکی از مشاغل دولتی را انتخاب کن.');return;}
    if(!accepted){setNotice('برای ثبت شغل، پذیرش قوانین الزامی است.');return;}
    try{localStorage.setItem('mf-government-job',selected);}catch{}
    setSaved(true);setNotice('درخواست شغل دولتی ثبت شد.');
  };
  const active=jobs.find(j=>j.id===selected);
  return <section className="mf-profile-modal" style={{maxWidth:680,maxHeight:'90vh',overflowY:'auto'}}>
    <header className="mf-modal-head"><div><p className="eyebrow">مدیریت من ← شغل من</p><h2>شغل من</h2></div><button onClick={onClose} aria-label="Close jobs">×</button></header>
    <div style={{padding:'12px 16px 20px'}}>
      <nav style={{display:'flex',gap:8,marginBottom:16,overflowX:'auto'}}>
        <span style={{padding:'9px 14px',borderRadius:10,background:'rgba(198,158,82,.2)',border:'1px solid rgba(198,158,82,.5)',fontWeight:800,whiteSpace:'nowrap'}}>شغل دولتی</span>
        <span style={{padding:'9px 14px',borderRadius:10,background:'rgba(255,255,255,.045)',opacity:.45,whiteSpace:'nowrap'}}>شغل غیردولتی</span>
        <span style={{padding:'9px 14px',borderRadius:10,background:'rgba(255,255,255,.045)',opacity:.45,whiteSpace:'nowrap'}}>شغل غیرقانونی</span>
      </nav>
      <p style={{opacity:.72,fontSize:13,margin:'0 0 14px'}}>برای ثبت شغل دولتی، یکی از موقعیت‌های زیر را انتخاب کن.</p>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10}}>
        {jobs.map(job=><button key={job.id} type="button" onClick={()=>{setSelected(job.id);setNotice('');}} aria-pressed={selected===job.id} style={{textAlign:'right',padding:14,borderRadius:14,border:selected===job.id?'2px solid #c9a45c':'1px solid rgba(255,255,255,.13)',background:selected===job.id?'rgba(201,164,92,.13)':'rgba(255,255,255,.045)',color:'inherit'}}>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:10}}>
            <span style={{width:52,height:52,display:'grid',placeItems:'center',borderRadius:12,background:job.tone+'28',border:'1px solid '+job.tone+'80',color:job.tone,fontSize:28}}>{job.icon}</span>
            <span><strong style={{display:'block',fontSize:16}}>{job.name}</strong><small style={{opacity:.65}}>{job.desc}</small></span>
          </div>
          <div style={{display:'grid',gap:6,fontSize:13}}>
            <span>حقوق روزانه: <b style={{color:'#d8b66d'}}>{job.salary.toLocaleString('fa-IR')} دلار</b></span>
            <span>مدرک موردنیاز: <b>{job.degree}</b></span>
            <span>امکان انتخاب شغل دوم غیردولتی: <b>دارد</b></span>
          </div>
          <div style={{marginTop:10,fontSize:12,color:selected===job.id?'#e5c77f':'#9ba4ad'}}>{selected===job.id?'✓ انتخاب‌شده':'برای انتخاب لمس کن'}</div>
        </button>)}
      </div>
      <div style={{marginTop:14,padding:13,borderRadius:12,background:'rgba(255,255,255,.045)',border:'1px solid rgba(255,255,255,.1)',fontSize:13,lineHeight:1.9}}>
        <b>شرط مدرک دانشگاهی</b>
        <p style={{margin:'4px 0 0',opacity:.75}}>مدرک رشته مرتبط باید از سامانه دانشگاهی استعلام و تأیید شود. اتصال استعلام به سامانه آموزشی در مرحله بعدی یکپارچه‌سازی می‌شود.</p>
      </div>
      <div style={{marginTop:12,padding:13,borderRadius:12,background:'rgba(180,65,65,.09)',border:'1px solid rgba(190,90,90,.24)',fontSize:13,lineHeight:1.9}}>
        <b>قانون تخلف</b>
        <p style={{margin:'4px 0 0'}}>بازیکن دارای شغل دولتی، در صورت ارتکاب سرقت، با اولین دستگیری توسط پلیس از شغل دولتی اخراج می‌شود.</p>
      </div>
      <label style={{display:'flex',alignItems:'flex-start',gap:9,margin:'16px 2px',fontSize:13,lineHeight:1.8}}>
        <input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} style={{width:18,height:18,marginTop:3,accentColor:'#c9a45c'}}/>
        <span>موارد بالا و قوانین مربوط به شغل دولتی را قبول دارم.</span>
      </label>
      {active&&<p style={{fontSize:12,opacity:.7}}>انتخاب فعلی: {active.name}{saved?' · ثبت‌شده در این مرورگر':''}</p>}
      {notice&&<p role="status" style={{fontSize:13,color:notice.includes('ثبت شد')?'#8fd2a5':'#e5b978'}}>{notice}</p>}
      <button type="button" onClick={confirm} style={{width:'100%',padding:13,border:0,borderRadius:12,background:'linear-gradient(135deg,#d4b36c,#96713a)',color:'#17130d',fontWeight:900,fontSize:15}}>تأیید و ثبت شغل</button>
      <p style={{fontSize:11,opacity:.5,margin:'10px 0 0'}}>ثبت فعلی در همین مرورگر ذخیره می‌شود؛ ثبت سراسری حساب و استعلام واقعی مدرک هنوز به سرویس سمت سرور متصل نشده است.</p>
    </div>
  </section>;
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
  const [managementOpen,setManagementOpen]=useState(false), [myJobsOpen,setMyJobsOpen]=useState(false);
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
  const [taxiDriverShareDraft,setTaxiDriverShareDraft]=useState('');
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
  const [crimeCooldowns, setCrimeCooldowns] = useState({});
  const [crimeArrests, setCrimeArrests] = useState(0);
  const [jailUntil, setJailUntil] = useState(0);
  const [criminalRecord, setCriminalRecord] = useState(false);
  const [dealerCatalog,setDealerCatalog]=useState([]), [dealerInventory,setDealerInventory]=useState([]), [dealerAccount,setDealerAccount]=useState(null), [dealerLedger,setDealerLedger]=useState([]), [dealerCategory,setDealerCategory]=useState('economy'), [dealerBusy,setDealerBusy]=useState(false);
  const [vehicleMarketListings,setVehicleMarketListings]=useState([]), [myMarketVehicles,setMyMarketVehicles]=useState([]), [vehicleMarketPrice,setVehicleMarketPrice]=useState({}), [vehicleMarketBusy,setVehicleMarketBusy]=useState(false);
  const [bankTransactions,setBankTransactions]=useState([]), [bankBusinessSummary,setBankBusinessSummary]=useState([]), [bankAdminVehicles,setBankAdminVehicles]=useState([]), [bankDebts,setBankDebts]=useState([]), [bankLoans,setBankLoans]=useState([]), [bankCollateral,setBankCollateral]=useState([]), [bankProperties,setBankProperties]=useState([]), [bankVehicles,setBankVehicles]=useState([]), [bankSettings,setBankSettings]=useState(null), [bankTreasury,setBankTreasury]=useState(null), [bankAdminLoans,setBankAdminLoans]=useState([]), [bankAdminDebts,setBankAdminDebts]=useState([]), [bankOwnedAssets,setBankOwnedAssets]=useState([]), [bankProfession,setBankProfession]=useState('taxi'), [bankAssetType,setBankAssetType]=useState('property'), [bankAssetId,setBankAssetId]=useState(''), [bankVehiclePriceId,setBankVehiclePriceId]=useState(''), [bankVehiclePrice,setBankVehiclePrice]=useState(''), [bankDebtUserId,setBankDebtUserId]=useState(''), [bankDebtAmount,setBankDebtAmount]=useState(''), [bankBusy,setBankBusy]=useState(false);
  const [taxiVehicles,setTaxiVehicles]=useState([]);
  const [taxiFleet,setTaxiFleet]=useState([]);
  const [taxiCompany,setTaxiCompany]=useState(false);
  const [taxiCompanyName,setTaxiCompanyName]=useState('');
  const [taxiTermsAccepted,setTaxiTermsAccepted]=useState(false);
  const [taxiRegistrationStatus,setTaxiRegistrationStatus]=useState(null);
  const [taxiModelDraft,setTaxiModelDraft]=useState('');
  const [taxiPlateDraft,setTaxiPlateDraft]=useState('');
  const [taxiBusy,setTaxiBusy]=useState(false);
  const [taxiContracts,setTaxiContracts]=useState([]);
  const [taxiTargetCompany,setTaxiTargetCompany]=useState('');
  const [taxiSelectedVehicle,setTaxiSelectedVehicle]=useState('');
  const [taxiDailyRent,setTaxiDailyRent]=useState('');
  const [taxiDuration,setTaxiDuration]=useState('30');
  const [taxiCompanies,setTaxiCompanies]=useState([]);
  const [taxiRideRows,setTaxiRideRows]=useState([]);
  const [taxiDrivers,setTaxiDrivers]=useState([]);
  const [taxiDriverInvites,setTaxiDriverInvites]=useState([]);
  const [taxiPendingDrivers,setTaxiPendingDrivers]=useState([]);
  const [taxiDriverMembership,setTaxiDriverMembership]=useState([]);
  const [taxiDriverDraft,setTaxiDriverDraft]=useState('');
  const [taxiLedger,setTaxiLedger]=useState([]);
  const [taxiPickup,setTaxiPickup]=useState('');
  const [taxiDestination,setTaxiDestination]=useState('');
  const [taxiSelectedCompany,setTaxiSelectedCompany]=useState('');
  const [realEstateUnits,setRealEstateUnits]=useState([]);
  const [realEstateAgents,setRealEstateAgents]=useState([]);
  const [realEstateListings,setRealEstateListings]=useState([]);
  const [realEstateLedger,setRealEstateLedger]=useState([]);
  const [realEstateUnitId,setRealEstateUnitId]=useState('');
  const [realEstateAgentId,setRealEstateAgentId]=useState('');
  const [realEstatePrice,setRealEstatePrice]=useState('');
  const [realEstateBusy,setRealEstateBusy]=useState(false);
  const [realEstateMyAgency,setRealEstateMyAgency]=useState(false);
  const [legalCases,setLegalCases]=useState([]);
  const [legalLedger,setLegalLedger]=useState([]);
  const [lawyerProgress,setLawyerProgress]=useState(null);
  const [isLawyer,setIsLawyer]=useState(false);
  const [legalDefendantId,setLegalDefendantId]=useState('');
  const [legalClaimAmount,setLegalClaimAmount]=useState('');
  const [legalSummary,setLegalSummary]=useState('');
  const [legalAwardDrafts,setLegalAwardDrafts]=useState({});
  const [legalBusy,setLegalBusy]=useState(false);
  const [isJudge,setIsJudge]=useState(false);
  const [isGunShop,setIsGunShop]=useState(false);
  const [gunShopOwnerId,setGunShopOwnerId]=useState('');
  const [isGunShopOwner,setIsGunShopOwner]=useState(false);
  const [generalShops,setGeneralShops]=useState([]);
  const [generalShopUnits,setGeneralShopUnits]=useState([]);
  const [generalShopInvites,setGeneralShopInvites]=useState([]);
  const [generalShopEmployees,setGeneralShopEmployees]=useState([]);
  const [generalShopPayroll,setGeneralShopPayroll]=useState([]);
  const [generalShopLedger,setGeneralShopLedger]=useState([]);
  const [generalShopPayments,setGeneralShopPayments]=useState([]);
  const [generalShopName,setGeneralShopName]=useState('');
  const [generalShopType,setGeneralShopType]=useState('general');
  const [generalShopUnitId,setGeneralShopUnitId]=useState('');
  const [generalShopSelected,setGeneralShopSelected]=useState('');
  const [generalShopEmployeeId,setGeneralShopEmployeeId]=useState('');
  const [generalShopFundAmount,setGeneralShopFundAmount]=useState('');
  const [generalShopLoanAssetType,setGeneralShopLoanAssetType]=useState('property');
  const [generalShopLoanAssetId,setGeneralShopLoanAssetId]=useState('');
  const [generalShopBusy,setGeneralShopBusy]=useState(false);
  const [gunCatalog,setGunCatalog]=useState([]);
  const [gunInventory,setGunInventory]=useState([]);
  const [gunEmployees,setGunEmployees]=useState([]);
  const [gunLedger,setGunLedger]=useState([]);
  const [gunProductCodeDraft,setGunProductCodeDraft]=useState('');
  const [gunPriceDraft,setGunPriceDraft]=useState('');
  const [gunStockDraft,setGunStockDraft]=useState('');
  const [gunEmployeeIdDraft,setGunEmployeeIdDraft]=useState('');
  const [gunEmployeeRoleDraft,setGunEmployeeRoleDraft]=useState('sales');
  const [gunBuyShopDraft,setGunBuyShopDraft]=useState('');
  const [gunBuyCodeDraft,setGunBuyCodeDraft]=useState('');
  const [gunBuyQtyDraft,setGunBuyQtyDraft]=useState('1');
  const [gunAdminCode,setGunAdminCode]=useState('');
  const [gunAdminName,setGunAdminName]=useState('');
  const [gunAdminMin,setGunAdminMin]=useState('');
  const [gunAdminMax,setGunAdminMax]=useState('');
  const [gunAdminReduction,setGunAdminReduction]=useState('0');
  const [gunAdminCriminal,setGunAdminCriminal]=useState(false);
  const [gunAdminStockOwner,setGunAdminStockOwner]=useState('');
  const [gunAdminStockCode,setGunAdminStockCode]=useState('');
  const [gunAdminStockQty,setGunAdminStockQty]=useState('');
  const [gunBusy,setGunBusy]=useState(false);
  const [adminCatalogCars,setAdminCatalogCars]=useState([]);
  const [adminCatalogGuns,setAdminCatalogGuns]=useState([]);
  const [adminCatalogBusy,setAdminCatalogBusy]=useState(false);
  const [adminCarId,setAdminCarId]=useState('');
  const [adminCarBrand,setAdminCarBrand]=useState('');
  const [adminCarModel,setAdminCarModel]=useState('');
  const [adminCarCategory,setAdminCarCategory]=useState('economy');
  const [adminCarPrice,setAdminCarPrice]=useState('');

  const [judgeRequests,setJudgeRequests]=useState([]);
  const [judgeAppointment,setJudgeAppointment]=useState(null);
  const [activeJudges,setActiveJudges]=useState([]);
  const [specialtyTask, setSpecialtyTask] = useState(null);
  const [claimedSpecialtyTask, setClaimedSpecialtyTask] = useState(null);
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
      try {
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
      let loadedCrimeState=null;
      if(loadedEconomyMode==='wallet'){
        const {data:crimeState,error:crimeStateError}=await supabase.rpc('get_player_crime_state_wallet_v1');
        if(crimeStateError)console.warn('Crime state:',crimeStateError.message); else loadedCrimeState=crimeState;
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
        if (loadedEconomyMode==='wallet' && loadedCrimeState){
          setCrimeCooldowns(loadedCrimeState.cooldowns||{});
          setCrimeArrests(Number(loadedCrimeState.arrests)||0);
          const op=loadedCrimeState.active_operation;
          if(op)setActiveJob({id:'crime-'+op.crime_type,title:op.title,crimeType:op.crime_type,alertId:op.alert_id,scene:op.scene,startedAt:Date.parse(op.started_at),endsAt:Date.parse(op.ends_at)});
          else setActiveJob(null);
        }else{
          if (data.crimeCooldowns) setCrimeCooldowns(data.crimeCooldowns);
          if (Number.isFinite(data.crimeArrests)) setCrimeArrests(data.crimeArrests);
        }
        if (Number.isFinite(data.jailUntil)) setJailUntil(data.jailUntil);
        setCriminalRecord(Boolean(data.criminalRecord));
        if (Array.isArray(data.familyMembers)) setFamilyMembers(data.familyMembers);
        if (Number.isFinite(data.incomeCollectedAt)) setIncomeCollectedAt(data.incomeCollectedAt);
      }
      setSaveReady(true);
      } catch (loadError) {
        console.error('Player initialization failed:', loadError);
        setProfile(current => current ?? {
          username: user.user_metadata?.username || user.email?.split('@')[0] || 'PLAYER',
          family_name: user.user_metadata?.family_name || 'New Family',
          created_at: user.created_at
        });
        setNotice('Some player data could not be loaded. You can enter the city; please refresh later.');
        setSaveReady(true);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    loadPlayer();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  async function loadResidentialUnits(buildingId) {
    setResidentialBusy(true);
    const {data:units,error}=await supabase.from('residential_units').select('*').eq('building_id',buildingId).order('unit_number');
    if(error){setNotice('Could not load apartment units: '+error.message);setResidentialBusy(false);return;}
    const ownerIds=[...new Set((units||[]).map(u=>u.owner_id).filter(Boolean))];
    const unitIds=(units||[]).map(u=>u.id);
    let profilesById={},officeByUnit={},shopByUnit={};
    const [ownersResult,officesResult,shopsResult]=await Promise.all([
      ownerIds.length?supabase.from('profiles').select('id,username').in('id',ownerIds):Promise.resolve({data:[]}),
      unitIds.length?supabase.from('player_commercial_offices').select('unit_id,office_type,status').in('unit_id',unitIds).eq('status','active'):Promise.resolve({data:[]}),
      unitIds.length?supabase.from('player_general_shops').select('unit_id,shop_name,status').in('unit_id',unitIds).neq('status','closed'):Promise.resolve({data:[]})
    ]);
    if(ownersResult.error||officesResult.error||shopsResult.error){setNotice('Could not load property business details.');setResidentialBusy(false);return;}
    profilesById=Object.fromEntries((ownersResult.data||[]).map(p=>[p.id,p.username]));
    officeByUnit=Object.fromEntries((officesResult.data||[]).map(o=>[o.unit_id,o]));
    shopByUnit=Object.fromEntries((shopsResult.data||[]).map(shop=>[shop.unit_id,shop]));
    const officeNames={general:'GENERAL BUSINESS',real_estate:'REAL ESTATE AGENCY',taxi:'TAXI COMPANY',lawyer:'LAW OFFICE',judge:'JUDICIAL OFFICE',gun_shop:'GUN SHOP'};
    setResidentialUnits((units||[]).map(u=>({...u,
      owner_username:u.owner_id?(profilesById[u.owner_id]||'PLAYER'):null,
      business_label:shopByUnit[u.id]?.shop_name||(officeByUnit[u.id]?officeNames[officeByUnit[u.id].office_type]||'REGISTERED BUSINESS':null)
    })));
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
    if(economyMode!=='wallet' && cash < Number(unit.price)){setNotice('Not enough cash to buy this property.');return;}
    setResidentialBusy(true);
    const purchaseRpc=unit.property_use==='shop'?'purchase_city_shop_wallet_v1':'purchase_residential_unit_wallet_v1';
    const {data,error}=economyMode==='wallet'
      ? await supabase.rpc(purchaseRpc,{p_unit_id:unit.id,p_request_id:crypto.randomUUID()})
      : await supabase.rpc('purchase_residential_unit',{p_unit_id:unit.id});
    if(error){
      const message=error.message.includes('UNIT_ALREADY_SOLD')?'This property has just been purchased by another player.':
        error.message.includes('NOT_ENOUGH_CASH')?'Not enough cash to buy this property.':
        error.message.includes('NOT_A_CITY_SHOP')?'This shop is not available for purchase.':error.message;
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
      const save_data = { cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord };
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
  }, [session?.user?.id, saveReady, economyMode, cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord]);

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
    supabase.from('taxi_economy_settings').select('daily_base_per_active_taxi,completed_ride_fare,driver_share_percent').eq('singleton',true).maybeSingle()
      .then(({data})=>{if(alive&&data){setTaxiDailyBaseDraft(data.daily_base_per_active_taxi==null?'':String(data.daily_base_per_active_taxi));setTaxiRideFareDraft(data.completed_ride_fare==null?'':String(data.completed_ride_fare));setTaxiDriverShareDraft(data.driver_share_percent==null?'':String(data.driver_share_percent));}});
    return ()=>{alive=false;};
  },[session?.user?.id,isCityAdmin]);

  async function saveTaxiRates(){
    if(!isCityAdmin||inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''||taxiDriverShareDraft.trim()==='')return;
    const base=Number(taxiDailyBaseDraft),fare=Number(taxiRideFareDraft),driverShare=Number(taxiDriverShareDraft);
    if(!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(fare)||fare<0||!Number.isFinite(driverShare)||driverShare<0||driverShare>100){setTaxiRateMessage('Enter valid non-negative rates and a driver share from 0 to 100%.');return;}
    setInflationBusy(true);setTaxiRateMessage('');
    const {error}=await supabase.rpc('admin_set_taxi_economy_v2',{p_daily_base:base,p_ride_fare:fare,p_driver_share_percent:driverShare});
    setInflationBusy(false);setTaxiRateMessage(error?error.message:'Taxi economy rates saved. Ride revenue is now split between the driver and company.');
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
  async function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;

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
      }else{
        setCash(v=>v+crime.reward);setRespect(v=>v+crime.respect);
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

  async function loadGeneralShopDashboard(){
    if(!session?.user?.id)return;
    const [{data:shops,error:shopError},{data:employees},{data:invites},{data:ownedUnits},{data:ownedProperties},{data:vehicles}]=await Promise.all([
      supabase.from('player_general_shops').select('*,unit:residential_units(unit_number,price)').order('created_at',{ascending:false}),
      supabase.from('player_general_shop_employees').select('*').order('invited_at',{ascending:false}),
      supabase.from('player_general_shop_employees').select('*,shop:player_general_shops(id,shop_name,owner_id)').eq('employee_id',session.user.id).eq('status','invited'),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use,building:residential_buildings(building_type,name)').eq('owner_id',session.user.id).eq('property_use','shop'),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',session.user.id),
      supabase.from('player_vehicles').select('id,make_model,plate,base_price').eq('owner_id',session.user.id).eq('status','available')
    ]);
    if(shopError){setNotice(shopError.message);return;}
    setGeneralShops(shops||[]);setGeneralShopEmployees(employees||[]);setGeneralShopInvites(invites||[]);setGeneralShopUnits(ownedUnits||[]);
    const mine=(shops||[]).filter(x=>x.owner_id===session.user.id);const ids=mine.map(x=>x.id);
    const [{data:pay},{data:ledger},{data:myPayments},{data:shopPayments}]=await Promise.all([
      ids.length?supabase.from('player_general_shop_payroll').select('*').in('shop_id',ids).order('payroll_date',{ascending:false}).limit(30):Promise.resolve({data:[]}),
      ids.length?supabase.from('player_general_shop_ledger').select('*').in('shop_id',ids).order('created_at',{ascending:false}).limit(50):Promise.resolve({data:[]}),
      supabase.from('player_general_shop_payments').select('*,shop:player_general_shops(shop_name)').eq('payee_id',session.user.id).order('payroll_date',{ascending:false}).limit(20),
      ids.length?supabase.from('player_general_shop_payments').select('*').in('shop_id',ids).order('payroll_date',{ascending:false}).limit(100):Promise.resolve({data:[]})
    ]);
    setGeneralShopPayroll(pay||[]);setGeneralShopLedger(ledger||[]);
    const paymentMap=new Map();[...(myPayments||[]),...(shopPayments||[])].forEach(p=>paymentMap.set(p.id,p));setGeneralShopPayments([...paymentMap.values()]);
    if(!generalShopSelected&&mine.length)setGeneralShopSelected(mine[0].id);
    setBankProperties(ownedProperties||[]);setBankVehicles(vehicles||[]);
  }
  async function createGeneralShop(){
    if(!generalShopUnitId||!generalShopName.trim())return;
    setGeneralShopBusy(true);const {data,error}=await supabase.rpc('register_general_shop_v1',{p_unit_id:generalShopUnitId,p_shop_name:generalShopName.trim(),p_shop_type:generalShopType});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopName('');setGeneralShopUnitId('');setGeneralShopSelected(data.shop_id);setNotice('Shop registered successfully.');await loadGeneralShopDashboard();
  }
  async function inviteGeneralShopEmployee(){
    if(!generalShopSelected||!generalShopEmployeeId.trim())return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('invite_general_shop_employee_v1',{p_shop_id:generalShopSelected,p_employee_id:generalShopEmployeeId.trim()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopEmployeeId('');setNotice('Invitation sent. Hiring fee: $300.');await loadGeneralShopDashboard();
  }
  async function respondGeneralShopInvite(inviteId,accept){
    setGeneralShopBusy(true);const {error}=await supabase.rpc('respond_general_shop_invite_v1',{p_invite_id:inviteId,p_accept:accept});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice(accept?'You joined the shop.':'Invitation declined.');await loadGeneralShopDashboard();
  }
  async function leaveGeneralShop(shopId){
    setGeneralShopBusy(true);const {error}=await supabase.rpc('leave_general_shop_v1',{p_shop_id:shopId});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice('You left the shop.');await loadGeneralShopDashboard();
  }
  async function fundGeneralShop(){
    const amount=Number(generalShopFundAmount);if(!generalShopSelected||!Number.isSafeInteger(amount)||amount<=0)return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('fund_general_shop_v1',{p_shop_id:generalShopSelected,p_amount:amount,p_request_id:crypto.randomUUID()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopFundAmount('');setNotice('Shop treasury funded.');await loadGeneralShopDashboard();
  }
  async function settleGeneralShopArrears(){
    if(!generalShopSelected)return;
    setGeneralShopBusy(true);
    const {data,error}=await supabase.rpc('settle_general_shop_arrears_v1',{p_shop_id:generalShopSelected,p_request_id:crypto.randomUUID()});
    setGeneralShopBusy(false);
    if(error){setNotice('Wage settlement failed: '+error.message);return;}
    setNotice('Wage arrears processed. Outstanding: '+Number(data?.outstanding_debt||0).toLocaleString('en-US')+' · Status: '+String(data?.shop_status||'unknown').toUpperCase());
    await loadGeneralShopDashboard();
    await loadBankDashboard();
  }
  async function requestGeneralShopLoan(){
    if(!generalShopSelected||!generalShopLoanAssetId)return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('request_general_shop_loan_v1',{p_shop_id:generalShopSelected,p_asset_type:generalShopLoanAssetType,p_asset_id:generalShopLoanAssetId,p_request_id:crypto.randomUUID()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Bank loan approved and transferred to shop treasury.');await loadGeneralShopDashboard();
  }
  async function loadGunShopDashboard(){
    if(!session?.user?.id)return;
    const [{data:catalog},{data:inventory},{data:employees},{data:office},{data:ledger}]=await Promise.all([
      supabase.from('gun_shop_catalog').select('*').eq('active',true).order('display_name'),
      supabase.from('gun_shop_inventory').select('*,catalog:gun_shop_catalog(*)').order('updated_at',{ascending:false}),
      supabase.from('gun_shop_employees').select('*').or('shop_owner.eq.'+session.user.id+',employee_id.eq.'+session.user.id).order('invited_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,created_at,metadata').eq('user_id',session.user.id).eq('reference_type','gun_shop_purchase').order('created_at',{ascending:false})
    ]);
    setGunCatalog(catalog||[]);setGunInventory(inventory||[]);setGunEmployees(employees||[]);setGunLedger(ledger||[]);const ownShop=office?.office_type==='gun_shop';const employeeShop=(employees||[]).find(e=>e.employee_id===session.user.id&&e.status==='active');setIsGunShop(ownShop||Boolean(employeeShop));setIsGunShopOwner(ownShop);setGunShopOwnerId(ownShop?session.user.id:(employeeShop?.shop_owner||''));
  }
  async function registerGunShop(){
    setGunBusy(true);const {error}=await supabase.rpc('register_gun_shop_v1');setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Gun shop registered. Ask city administration to seed approved catalogue stock.');await loadGunShopDashboard();
  }
  async function setGunShopPrice(){
    const price=Number(gunPriceDraft);if(!gunProductCodeDraft||!Number.isSafeInteger(price)||price<=0)return;
    setGunBusy(true);const {error}=await supabase.rpc('owner_set_gun_shop_price_v1',{p_product_code:gunProductCodeDraft,p_price:price});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Shop price updated.');await loadGunShopDashboard();
  }
  async function removeGunEmployee(employeeId){
    setGunBusy(true);const {error}=await supabase.rpc('remove_gun_shop_employee_v1',{p_employee_id:employeeId});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Employee access removed.');await loadGunShopDashboard();
  }
  async function inviteGunEmployee(){
    if(!gunEmployeeIdDraft.trim())return;setGunBusy(true);
    const {error}=await supabase.rpc('invite_gun_shop_employee_v1',{p_employee_id:gunEmployeeIdDraft.trim(),p_role:gunEmployeeRoleDraft});setGunBusy(false);
    if(error){setNotice(error.message);return;}setGunEmployeeIdDraft('');setNotice('Employee invitation sent.');await loadGunShopDashboard();
  }
  async function respondGunInvite(id,accept){
    setGunBusy(true);const {error}=await supabase.rpc('respond_gun_shop_employee_invite_v1',{p_invite_id:id,p_accept:accept});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice(accept?'Employee invitation accepted.':'Employee invitation declined.');await loadGunShopDashboard();
  }
  async function acceptGunInvite(id){return respondGunInvite(id,true);}
  async function leaveGunShop(){
    setGunBusy(true);const {error}=await supabase.rpc('leave_gun_shop_v1');setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('You left the gun shop.');await loadGunShopDashboard();
  }
  async function buyGunProduct(shopOwner=gunBuyShopDraft,productCode=gunBuyCodeDraft){
    const qty=Number(gunBuyQtyDraft);if(!shopOwner||!productCode||!Number.isInteger(qty)||qty<1)return;
    setGunBusy(true);const {data,error}=await supabase.rpc('buy_gun_shop_product_v1',{p_shop_owner:shopOwner,p_product_code:productCode,p_quantity:qty,p_request_id:crypto.randomUUID()});setGunBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.buyer_balance)))setCash(Number(data.buyer_balance));setNotice('Purchase complete. '+qty+' item(s) added to your inventory.');await loadGunShopDashboard();
  }
  async function adminSaveGunCatalog(){
    const min=Number(gunAdminMin),max=Number(gunAdminMax),reduction=Number(gunAdminReduction);
    if(!gunAdminCode.trim()||!gunAdminName.trim()||!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||!Number.isInteger(reduction))return;
    setGunBusy(true);const {error}=await supabase.rpc('admin_set_gun_shop_catalog_item_v1',{p_code:gunAdminCode.trim(),p_name:gunAdminName.trim(),p_min_price:min,p_max_price:max,p_criminal_only:gunAdminCriminal,p_mission_reduction_seconds:reduction});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Gun shop catalogue item saved.');await loadGunShopDashboard();await loadAdminBusinessCatalogs();
  }

  async function loadAdminBusinessCatalogs(){
    setAdminCatalogBusy(true);
    const {data,error}=await supabase.rpc('admin_get_business_catalogs_v1');
    setAdminCatalogBusy(false);
    if(error){setNotice('Could not load business catalogs: '+error.message);return;}
    setAdminCatalogCars(data?.cars||[]);setAdminCatalogGuns(data?.guns||[]);
  }
  async function adminSaveCarCatalogItem(){
    const price=Number(adminCarPrice);
    if(!adminCarId.trim()||!adminCarBrand.trim()||!adminCarModel.trim()||!Number.isSafeInteger(price)||price<=0)return;
    setAdminCatalogBusy(true);
    const {error}=await supabase.rpc('admin_upsert_car_dealer_catalog_item_v1',{
      p_id:adminCarId.trim(),p_brand:adminCarBrand.trim(),p_model:adminCarModel.trim(),
      p_category:adminCarCategory,p_purchase_price:price,p_active:true
    });
    setAdminCatalogBusy(false);
    if(error){setNotice('Vehicle catalog save failed: '+error.message);return;}
    setNotice('Vehicle catalog item saved.');
    setAdminCarId('');setAdminCarBrand('');setAdminCarModel('');setAdminCarPrice('');
    await loadAdminBusinessCatalogs();await loadCarDealerDashboard();
  }
  async function adminToggleCatalogItem(kind,item){
    setAdminCatalogBusy(true);
    const {error}=kind==='car'
      ?await supabase.rpc('admin_set_car_dealer_catalog_active_v1',{p_id:item.id,p_active:!item.active})
      :await supabase.rpc('admin_set_gun_shop_catalog_active_v1',{p_product_code:item.product_code,p_active:!item.active});
    setAdminCatalogBusy(false);
    if(error){setNotice('Catalog update failed: '+error.message);return;}
    setNotice('Catalog status updated.');
    await loadAdminBusinessCatalogs();await loadCarDealerDashboard();await loadGunShopDashboard();
  }
  async function adminGrantGunStock(){
    const qty=Number(gunAdminStockQty);if(!gunAdminStockOwner.trim()||!gunAdminStockCode||!Number.isInteger(qty)||qty<0)return;
    setGunBusy(true);const {error}=await supabase.rpc('admin_grant_gun_shop_stock_v1',{p_shop_owner:gunAdminStockOwner.trim(),p_product_code:gunAdminStockCode,p_stock:qty});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Shop inventory stock updated.');await loadGunShopDashboard();
  }

  async function loadLegalDashboard(){
    if(!session?.user?.id)return;
    const [{data:cases},{data:progress},{data:office},{data:requests},{data:appointment},{data:judges},{data:ledger}]=await Promise.all([
      supabase.from('legal_cases').select('*').order('created_at',{ascending:false}),
      supabase.from('player_lawyer_progress').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle(),
      supabase.from('judge_appointment_requests').select('*').order('requested_at',{ascending:false}),
      supabase.from('player_judicial_appointments').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('player_judicial_appointments').select('*').eq('status','active'),
      supabase.from('wallet_transactions').select('amount,metadata,reference_type').eq('user_id',session.user.id).eq('reference_type','legal_case')
    ]);
    setLegalCases(cases||[]);setLawyerProgress(progress||null);setIsLawyer(office?.office_type==='lawyer');setJudgeRequests(requests||[]);setJudgeAppointment(appointment||null);setIsJudge(appointment?.status==='active');setActiveJudges(judges||[]);setLegalLedger(ledger||[]);
  }
  async function registerLawyer(){
    setLegalBusy(true);const {error}=await supabase.rpc('register_lawyer_v1');setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Lawyer practice activated. You can now review eligible complaints.');await loadLegalDashboard();
  }
  async function fileLegalComplaint(){
    const amount=Number(legalClaimAmount);
    if(!legalDefendantId.trim()||!Number.isSafeInteger(amount)||amount<=0||legalSummary.trim().length<10)return;
    setLegalBusy(true);
    const {error}=await supabase.rpc('file_legal_complaint_v1',{p_defendant_id:legalDefendantId.trim(),p_claim_amount:amount,p_summary:legalSummary.trim(),p_request_id:crypto.randomUUID()});
    setLegalBusy(false);
    if(error){setNotice(error.message);return;}
    setLegalDefendantId('');setLegalClaimAmount('');setLegalSummary('');setNotice('Complaint filed and added to the case register.');await loadLegalDashboard();
  }
  async function acceptLegalCase(caseId){
    setLegalBusy(true);const {error}=await supabase.rpc('accept_lawyer_case_v1',{p_case_id:caseId});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Case accepted under the 30% success-fee contract.');await loadLegalDashboard();
  }
  async function submitJudgeRequest(){
    setLegalBusy(true);const {error}=await supabase.rpc('submit_judge_appointment_request_v1');setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Judge appointment request submitted for root-admin review.');await loadLegalDashboard();
  }
  async function reviewJudgeRequest(id,approve){
    setLegalBusy(true);const {error}=await supabase.rpc('admin_review_judge_appointment_v1',{p_request_id:id,p_approve:approve,p_note:''});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice(approve?'Judge appointment approved; lawyer practice suspended.':'Judge appointment request rejected.');await loadLegalDashboard();
  }
  async function revokeJudge(userId){
    setLegalBusy(true);const {error}=await supabase.rpc('admin_revoke_judicial_appointment_v1',{p_user_id:userId,p_note:'Administrative review'});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Judicial appointment revoked.');await loadLegalDashboard();
  }

  async function decideLegalCase(caseId,approved){
    const amount=approved?Number(legalAwardDrafts[caseId]||0):0;
    if(approved&&(!Number.isSafeInteger(amount)||amount<=0))return;
    setLegalBusy(true);const {error}=await supabase.rpc('admin_decide_legal_case_v1',{p_case_id:caseId,p_award_amount:amount,p_approve:approved});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice(approved?'Ruling recorded and award distributed atomically.':'Complaint rejected and closed.');await loadLegalDashboard();
  }

  async function loadRealEstateDashboard(){
    if(!session?.user?.id)return;
    const userId=session.user.id;
    const [unitsResult,agentsResult,listingsResult,officeResult,ledgerResult]=await Promise.all([
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',userId).order('unit_number').limit(200),
      supabase.from('player_commercial_offices').select('user_id,unit_id').eq('office_type','real_estate').eq('status','active').limit(200),
      supabase.from('real_estate_mandates').select('*,unit:residential_units(id,unit_number,floor_number,building_id,property_use,owner_id,price,building:residential_buildings(name,neighborhood,building_type))').order('created_at',{ascending:false}).limit(200),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',userId).eq('status','active').maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,reference_id,metadata,created_at,idempotency_key').eq('user_id',userId).eq('reference_type','real_estate_mandate').order('created_at',{ascending:false}).limit(200)
    ]);
    const loadError=[unitsResult,agentsResult,listingsResult,officeResult,ledgerResult].find(result=>result.error)?.error;
    if(loadError){setNotice('Could not load real-estate data: '+loadError.message);return;}
    setRealEstateUnits(unitsResult.data||[]);
    setRealEstateAgents(agentsResult.data||[]);
    setRealEstateListings(listingsResult.data||[]);
    setRealEstateMyAgency(officeResult.data?.office_type==='real_estate');
    setRealEstateLedger(ledgerResult.data||[]);
  }
  async function registerRealEstateAgency(){
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('register_real_estate_agent_v1');
    setRealEstateBusy(false);
    if(error){setNotice('Agency registration failed: '+error.message);return;}
    setNotice('Your commercial office is now registered as a real-estate agency.');
    await loadRealEstateDashboard();
  }
  async function grantRealEstateMandate(){
    const askingPrice=Number(realEstatePrice);
    if(!realEstateUnitId||!realEstateAgentId||!Number.isSafeInteger(askingPrice)||askingPrice<=0)return;
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('grant_real_estate_mandate_v1',{
      p_unit_id:realEstateUnitId,p_agent_id:realEstateAgentId,
      p_asking_price:askingPrice,p_request_id:crypto.randomUUID()
    });
    setRealEstateBusy(false);
    if(error){setNotice('Property mandate failed: '+error.message);return;}
    setRealEstateUnitId('');setRealEstateAgentId('');setRealEstatePrice('');
    setNotice('Exclusive sale mandate published to the city property market.');
    await loadRealEstateDashboard();
  }
  async function revokeRealEstateMandate(mandateId){
    if(!mandateId||realEstateBusy)return;
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('revoke_real_estate_mandate_v1',{p_mandate_id:mandateId});
    setRealEstateBusy(false);
    if(error){setNotice('Mandate cancellation failed: '+error.message);return;}
    setNotice('Property mandate revoked. The property remains in your ownership.');
    await loadRealEstateDashboard();
  }
  async function buyRealEstateListing(mandateId){
    if(!mandateId||realEstateBusy)return;
    setRealEstateBusy(true);
    const {data,error}=await supabase.rpc('buy_real_estate_listing_v1',{
      p_mandate_id:mandateId,p_request_id:crypto.randomUUID()
    });
    setRealEstateBusy(false);
    if(error){setNotice('Property purchase failed: '+error.message);await loadRealEstateDashboard();return;}
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Property purchased successfully. Ownership and the seller/agency payments have been updated.');
    await loadRealEstateDashboard();
  }
  async function loadTaxiDashboard(){
    if(!session?.user?.id)return;
    const userId=session.user.id;
    const [vehiclesResult,fleetResult,officeResult,contractsResult,companiesResult,ridesResult,driversResult,ledgerResult,registrationResult]=await Promise.all([
      supabase.from('player_vehicles').select('*').eq('owner_id',userId).order('created_at',{ascending:false}),
      supabase.from('taxi_fleet').select('*,vehicle:player_vehicles(*)').eq('company_id',userId).order('added_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status,company_name').eq('user_id',userId).eq('status','active').maybeSingle(),
      supabase.from('taxi_rental_contracts').select('*,vehicle:player_vehicles(*)').or('vehicle_owner_id.eq.'+userId+',taxi_company_id.eq.'+userId).order('created_at',{ascending:false}).limit(100),
      supabase.from('player_commercial_offices').select('user_id').eq('office_type','taxi').eq('status','active'),
      supabase.from('taxi_ride_dispatch').select('*').or('company_id.eq.'+userId+',passenger_id.eq.'+userId+',driver_id.eq.'+userId).order('requested_at',{ascending:false}).limit(200),
      supabase.from('taxi_company_drivers').select('*').or('company_id.eq.'+userId+',driver_id.eq.'+userId).order('created_at',{ascending:false}).limit(100),
      supabase.from('wallet_transactions').select('amount,transaction_type,reference_type,created_at,metadata,idempotency_key').eq('user_id',userId).in('reference_type',['taxi_ride','taxi_daily_base','taxi_rental']).order('created_at',{ascending:false}).limit(200),
      supabase.rpc('get_taxi_registration_status_v1')
    ]);
    const loadError=[vehiclesResult,fleetResult,officeResult,contractsResult,companiesResult,ridesResult,driversResult,ledgerResult,registrationResult].find(result=>result.error)?.error;
    if(loadError){setNotice('Could not load taxi company data: '+loadError.message);return;}
    const vehicles=vehiclesResult.data||[],fleet=fleetResult.data||[],office=officeResult.data;
    setTaxiRegistrationStatus(registrationResult.data||null);
    if(office?.company_name)setTaxiCompanyName(office.company_name);
    const contracts=contractsResult.data||[],companies=companiesResult.data||[],rides=ridesResult.data||[],drivers=driversResult.data||[],ledger=ledgerResult.data||[];
    setTaxiVehicles(vehicles);setTaxiFleet(fleet);setTaxiCompany(office?.office_type==='taxi');setTaxiContracts(contracts);setTaxiCompanies(companies);setTaxiRideRows(rides);
    setTaxiDrivers(drivers.filter(d=>d.company_id===userId&&d.status==='active'));
    setTaxiPendingDrivers(drivers.filter(d=>d.company_id===userId&&d.status==='invited'));
    setTaxiDriverMembership(drivers.filter(d=>d.driver_id===userId&&d.status==='active'));
    setTaxiDriverInvites(drivers.filter(d=>d.driver_id===userId&&d.status==='invited'));
    setTaxiLedger(ledger);
  }
  async function loadBankDashboard(){
    if(!session?.user?.id)return;
    const [{data:debts},{data:loans},{data:collateral},{data:properties},{data:vehicles},{data:settings},{data:treasury},{data:transactions,error:transactionsError},{data:businessSummary,error:businessSummaryError}]=await Promise.all([
      supabase.from('profession_debts').select('*').eq('user_id',session.user.id).order('updated_at',{ascending:false}),
      supabase.from('bank_loans').select('*').eq('borrower_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('bank_loan_collateral').select('*').eq('owner_id',session.user.id).order('pledged_at',{ascending:false}),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',session.user.id).order('unit_number'),
      supabase.from('player_vehicles').select('id,make_model,plate,base_price,status').eq('owner_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('bank_economy_settings').select('*').eq('singleton',true).maybeSingle(),
      isCityAdmin?supabase.from('bank_treasury').select('*').eq('singleton',true).maybeSingle():Promise.resolve({data:null}),
      supabase.from('wallet_transactions').select('id,transaction_type,amount,balance_after,reference_type,reference_id,metadata,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(100),
      supabase.from('player_business_economy_summary_v1').select('*').order('reference_type').order('transaction_type')
    ]);
    if(transactionsError||businessSummaryError){setNotice('Could not load central economy report: '+(transactionsError||businessSummaryError).message);return;}
    setBankTransactions(transactions||[]);setBankBusinessSummary(businessSummary||[]);
    setBankDebts((debts||[]).filter(d=>!String(d.profession||'').startsWith('shop:')));setBankLoans(loans||[]);setBankCollateral(collateral||[]);setBankProperties(properties||[]);setBankVehicles(vehicles||[]);setBankSettings(settings||null);setBankTreasury(treasury||null);
    if(isCityAdmin){
      const [{data:allLoans},{data:allDebts},{data:ownedAssets},{data:allVehicles}]=await Promise.all([
        supabase.from('bank_loans').select('*').order('created_at',{ascending:false}).limit(100),
        supabase.from('profession_debts').select('*').order('updated_at',{ascending:false}).limit(100),
        supabase.from('bank_owned_assets').select('*').order('acquired_at',{ascending:false}).limit(100),
        supabase.from('player_vehicles').select('id,make_model,plate,base_price').order('created_at',{ascending:false}).limit(200)
      ]);
      setBankAdminLoans(allLoans||[]);setBankAdminDebts(allDebts||[]);setBankOwnedAssets(ownedAssets||[]);setBankAdminVehicles(allVehicles||[]);
    }
  }
  async function requestBankLoan(){
    if(!bankProfession||!bankAssetId)return;
    setBankBusy(true);
    const {data,error}=await supabase.rpc('request_profession_loan_v1',{p_profession:bankProfession,p_asset_type:bankAssetType,p_asset_id:bankAssetId,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Bank loan issued: $'+Number(data.principal||0).toLocaleString('en-US')+' · repayment due in '+data.due_days+' days.');
    setBankAssetId('');await loadBankDashboard();
  }
  async function settleBankDebt(profession){
    setBankBusy(true);
    const {data,error}=await supabase.rpc('settle_profession_debt_v1',{p_profession:profession,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Debt settled: $'+Number(data.total_paid||0).toLocaleString('en-US')+' including fee.');await loadBankDashboard();
  }
  async function repayBankLoan(loanId){
    setBankBusy(true);
    const {data,error}=await supabase.rpc('repay_bank_loan_v1',{p_loan_id:loanId,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Loan repaid. Collateral has been released.');await loadBankDashboard();
  }
  async function adminSetBankVehiclePrice(){
    const price=Number(bankVehiclePrice);
    if(!bankVehiclePriceId||!Number.isSafeInteger(price)||price<=0)return;
    setBankBusy(true);
    const {error}=await supabase.rpc('admin_set_vehicle_base_price_v1',{p_vehicle_id:bankVehiclePriceId,p_base_price:price});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Vehicle base price updated.');setBankVehiclePrice('');setBankVehiclePriceId('');await loadBankDashboard();
  }
  async function adminAddProfessionDebt(){
    const amount=Number(bankDebtAmount);
    if(!bankDebtUserId.trim()||!bankProfession||!Number.isSafeInteger(amount)||amount<=0)return;
    setBankBusy(true);
    const {error}=await supabase.rpc('admin_record_profession_debt_v1',{p_user_id:bankDebtUserId.trim(),p_profession:bankProfession,p_amount:amount,p_creditor_id:null,p_reference_type:'admin_adjustment',p_reference_id:crypto.randomUUID(),p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Profession debt recorded.');setBankDebtAmount('');await loadBankDashboard();
  }
  async function registerTaxiCompany(){
    if(!taxiCompanyName.trim()||!taxiTermsAccepted)return;
    setTaxiBusy(true);
    const {data,error}=await supabase.rpc('register_taxi_company_wallet_v2',{
      p_company_name:taxiCompanyName.trim(),p_request_id:crypto.randomUUID(),p_accept_terms:taxiTermsAccepted
    });
    setTaxiBusy(false);
    if(error){
      const code=String(error.message||'').match(/[A-Z_]{4,}/)?.[0]||'';
      const messages={
        TAXI_STRUCTURE_UNIT_REQUIRED:'You need to own an eligible commercial unit first.',
        MINIMUM_FIVE_OWNED_VEHICLES_REQUIRED:'At least five available vehicles must be registered to your property.',
        DRIVING_LICENSE_REQUIRED:'A valid driving licence is required.',
        INSUFFICIENT_FUNDS:'Your wallet balance is not enough for the $1,000 licence fee.',
        TERMS_NOT_ACCEPTED:'Please accept the conditions before continuing.',
        INVALID_COMPANY_NAME:'Company name must contain 2 to 40 characters.'
      };
      setNotice(messages[code]||error.message);await loadTaxiDashboard();return;
    }
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setTaxiCompanyName(data?.company_name||taxiCompanyName);
    setTaxiTermsAccepted(false);
    setNotice('Taxi company registered successfully. The $1,000 licence fee has been paid.');
    await loadTaxiDashboard();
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
  async function inviteTaxiDriver(){
    if(!taxiDriverDraft.trim())return;
    setTaxiBusy(true);const {error}=await supabase.rpc('invite_taxi_driver_v1',{p_driver_id:taxiDriverDraft.trim()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setTaxiDriverDraft('');setNotice('Driver invitation sent.');await loadTaxiDashboard();
  }
  async function acceptTaxiDriverInvite(id){
    setTaxiBusy(true);const {error}=await supabase.rpc('accept_taxi_driver_invite_v1',{p_invite_id:id});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Taxi driver invitation accepted.');await loadTaxiDashboard();
  }

  async function requestTaxiRide(){
    if(!taxiSelectedCompany||!taxiPickup.trim()||!taxiDestination.trim())return;
    setTaxiBusy(true);
    const {error}=await supabase.rpc('request_taxi_ride_v1',{p_company_id:taxiSelectedCompany,p_pickup:taxiPickup.trim(),p_destination:taxiDestination.trim(),p_request_id:crypto.randomUUID()});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setTaxiPickup('');setTaxiDestination('');setNotice('Taxi request sent. The company will assign an available vehicle.');await loadTaxiDashboard();
  }
  async function acceptTaxiRide(rideId,vehicleId,driverId){
    setTaxiBusy(true);const {error}=await supabase.rpc('accept_taxi_ride_v1',{p_ride_id:rideId,p_vehicle_id:vehicleId,p_driver_id:driverId});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Ride accepted. Complete it after the required trip duration.');await loadTaxiDashboard();
  }
  async function completeTaxiRide(rideId){
    setTaxiBusy(true);
    const {data,error}=await supabase.rpc('complete_taxi_ride_v1',{p_ride_id:rideId});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Ride completed. Fare received: $'+Number(data.fare||0).toLocaleString('en-US'));
    await loadTaxiDashboard();
  }
  async function claimTaxiBase(){
    setTaxiBusy(true);const {data,error}=await supabase.rpc('claim_taxi_daily_base_v1',{p_request_id:crypto.randomUUID()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Daily taxi base revenue claimed: $' + Number(data.amount || 0).toLocaleString('en-US'));
  }

  async function loadVehicleMarket(){
    if(!session?.user?.id)return;
    const [listings,vehicles]=await Promise.all([
      supabase.from('player_vehicle_market_listings').select('*').eq('status','active').order('created_at',{ascending:false}).limit(100),
      supabase.from('player_vehicles').select('id,make_model,plate,condition_percent,base_price,status').eq('owner_id',session.user.id).eq('status','available').order('created_at',{ascending:false})
    ]);
    if(listings.error||vehicles.error){setNotice('Vehicle market could not load: '+(listings.error||vehicles.error).message);return;}
    setVehicleMarketListings(listings.data||[]);setMyMarketVehicles(vehicles.data||[]);
  }
  async function listMyVehicle(vehicle){
    const price=Number(vehicleMarketPrice[vehicle.id]);
    if(!Number.isSafeInteger(price)||price<=0){setNotice('Enter a valid asking price.');return;}
    setVehicleMarketBusy(true);
    const {error}=await supabase.rpc('list_player_vehicle_v1',{p_vehicle_id:vehicle.id,p_asking_price:price});
    setVehicleMarketBusy(false);
    if(error){setNotice('Vehicle listing failed: '+error.message);return;}
    setNotice(vehicle.make_model+' listed for $'+price.toLocaleString('en-US')+'.');
    await loadVehicleMarket();
  }
  async function buyMarketVehicle(listing){
    setVehicleMarketBusy(true);
    const {data,error}=await supabase.rpc('buy_player_vehicle_listing_v1',{p_listing_id:listing.id,p_request_id:crypto.randomUUID()});
    setVehicleMarketBusy(false);
    if(error){setNotice('Vehicle purchase failed: '+error.message);return;}
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
    setNotice(listing.make_model+' purchased and transferred to your garage.');
    await loadVehicleMarket();
  }
  async function cancelMarketListing(listing){
    setVehicleMarketBusy(true);
    const {error}=await supabase.rpc('cancel_player_vehicle_listing_v1',{p_listing_id:listing.id});
    setVehicleMarketBusy(false);
    if(error){setNotice('Listing cancellation failed: '+error.message);return;}
    setNotice('Vehicle listing cancelled.');
    await loadVehicleMarket();
  }
  async function loadCarDealerDashboard(){
    if(!session?.user?.id)return;
    const [catalog,inventory,account,ledger]=await Promise.all([
      supabase.from('car_dealer_catalog').select('*').eq('active',true).order('purchase_price'),
      supabase.from('car_dealer_inventory').select('*').eq('owner_id',session.user.id).order('purchased_at',{ascending:false}),
      supabase.from('car_dealer_accounts').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,created_at,metadata,reference_type').eq('user_id',session.user.id).in('reference_type',['car_dealer_catalog','car_dealer_inventory']).order('created_at',{ascending:false}).limit(100)
    ]);
    if(catalog.error||inventory.error||account.error||ledger.error){setNotice('Could not load showroom: '+(catalog.error||inventory.error||account.error||ledger.error).message);return;}
    setDealerCatalog(catalog.data||[]);setDealerInventory(inventory.data||[]);setDealerAccount(account.data||null);setDealerLedger(ledger.data||[]);
  }
  async function buyDealerCar(car,source){
    setDealerBusy(true);
    const {data,error}=await supabase.rpc('car_dealer_purchase_v1',{p_catalog_id:car.id,p_source:'wallet',p_request_id:crypto.randomUUID()});
    setDealerBusy(false);
    if(error){setNotice('Vehicle purchase failed: '+error.message);return;}
    setNotice(car.brand+' '+car.model+' added to your showroom. Sale price: $'+Number(data.sale_price).toLocaleString('en-US'));
    await loadCarDealerDashboard();
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
  }
  async function sellDealerCar(car){
    setDealerBusy(true);
    const {data,error}=await supabase.rpc('car_dealer_sell_v1',{p_inventory_id:car.id,p_request_id:crypto.randomUUID()});
    setDealerBusy(false);
    if(error){setNotice('Vehicle sale failed: '+error.message);return;}
    setNotice('Vehicle sold. $'+Number(data.sale_price).toLocaleString('en-US')+' deposited · Profit $'+Number(data.profit).toLocaleString('en-US'));
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
    await loadCarDealerDashboard();
  }
  async function startCrime(crime){
    if(activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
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

    <nav className="tabs game-nav">{[['city','🏠','CITY'],['empire','🏛️','EMPIRE'],['market','🏘️','HOUSING'],['territory','🚩','TERRITORY'],['family','♟️','FAMILY'],['wars','⚔️','WARS'],['rankings','🏆','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span><small>{label}</small></button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="mf-game-hud">
          <div className="mf-profile-hud-card">
            <button type="button" className="mf-player-card profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile">
              <span className="mf-player-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</span>
              <span className="mf-player-info"><b>{profile?.username||'PLAYER'}</b><small>{networkFamily?.name||profile?.family_name||'INDEPENDENT'} · DON</small><span className="mf-level-line"><strong>PROGRESS</strong><i><em style={{width:storyObjective.progress+'%'}}/></i><small>{storyObjective.progress}%</small></span></span>
            </button>
            <button className="mf-profile-settings" aria-label="Settings" title="Settings" onClick={()=>{setProfileTab('profile');setProfileMessage('');setProfileOpen(true);}}>⚙</button>
          </div>
          <div className="mf-resource-bar">
            <div className="mf-resource cash"><span className="mf-resource-icon">💵</span><span><small>CASH</small><b>$ {cash.toLocaleString('en-US')}</b></span><button aria-label="Cash options" onClick={()=>setTab('market')}>+</button></div>
            <div className="mf-resource respect"><span className="mf-resource-icon">⭐</span><span><small>RESPECT</small><b>{respect.toLocaleString('en-US')}</b></span><button aria-label="Respect options" onClick={()=>setTab('family')}>+</button></div>
            <div className="mf-resource power"><span className="mf-resource-icon">⚡</span><span><small>POWER</small><b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><button aria-label="Power options" onClick={()=>setTab('empire')}>+</button></div>
            <div className="mf-resource income"><span className="mf-resource-icon">📈</span><span><small>INCOME / H</small><b>$ {incomePerHour.toLocaleString('en-US')}</b></span><button aria-label="Income options" onClick={()=>setTab('empire')}>+</button></div>
          </div>
          <div className="mf-hud-actions">
            <button aria-label="Feedback and chat" title="Feedback / Chat" onClick={()=>setChatOpen(true)}>✉</button>
            <button className="mf-ranking-shortcut" onClick={()=>setTab('rankings')} aria-label="Player rankings" title="Player rankings">🏆</button>
          </div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">{selectedResidentialBuilding.building_type==='commercial'?'COMMERCIAL PROPERTY MARKET':'RESIDENTIAL PROPERTY MARKET'}</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>{selectedResidentialBuilding.building_type==='commercial'?'SHOPS':'APARTMENTS'}</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>{unit.property_use==='shop'?'SHOP':'UNIT'} {String(unit.unit_number).padStart(2,'0')}</b><small>{unit.property_use==='shop'?'COMMERCIAL SPACE': 'FLOOR '+unit.floor_number+' · APT '+unit.unit_in_floor}</small>{(unit.property_use==='commercial'||unit.property_use==='shop'||unit.business_label)&&<small className="commercial-use-tag">{unit.business_label||'COMMERCIAL SPACE'}{unit.business_label?' · REGISTERED':' · AVAILABLE FOR BUSINESS'}</small>}</div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{selectedResidentialBuilding.building_type!=='commercial'&&unit.property_use==='residential'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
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
      <p className="eyebrow">CITY PROPERTY EXCHANGE</p><h2>Property Market</h2>
      <p className="muted">Buy residential apartments and vacant commercial shop buildings. Each property can have only one owner and is visible to every player on the shared city map.</p>
      <h3 className="market-section-heading">RESIDENTIAL APARTMENTS · $10,000–$100,000</h3>
      <div className="market-grid residential-market-grid">{residentialBuildings.filter(building=>building.building_type!=='commercial').map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW APARTMENTS ↗</button></article>)}</div>
      <h3 className="market-section-heading">COMMERCIAL SHOP BUILDINGS · $20,000–$50,000</h3>
      <div className="market-grid residential-market-grid">{residentialBuildings.filter(building=>building.building_type==='commercial').map(building=><article className="market-card residential-market-card commercial-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">▣</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">Vacant shop · Ready for purchase</p><div className="detail-row"><span>Shop purchase price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW SHOP & BUY ↗</button></article>)}</div>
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
              <p className="inflation-preview">Configure daily base income per active taxi, the fare for each completed ride, and the share paid to the assigned driver. The remaining fare goes to the company.</p>
              <div className="inflation-config-grid"><label>DAILY BASE / TAXI<input type="number" min="0" step="1" value={taxiDailyBaseDraft} onChange={e=>setTaxiDailyBaseDraft(e.target.value)} placeholder="Not configured"/></label><label>FARE / COMPLETED RIDE<input type="number" min="0" step="1" value={taxiRideFareDraft} onChange={e=>setTaxiRideFareDraft(e.target.value)} placeholder="Not configured"/></label><label>DRIVER SHARE (%)<input type="number" min="0" max="100" step="0.1" value={taxiDriverShareDraft} onChange={e=>setTaxiDriverShareDraft(e.target.value)} placeholder="Not configured"/></label></div>
              <p className="inflation-preview">Each completed ride pays this percentage to the assigned driver; the remaining amount goes to the taxi company. The owner can also drive and receive the full fare.</p>
              <button className="gold-button" disabled={inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''||taxiDriverShareDraft.trim()===''} onClick={saveTaxiRates}>{inflationBusy?'SAVING…':'SAVE TAXI RATES'}</button>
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


    <button type="button" aria-label="مدیریت" onClick={()=>setManagementOpen(true)} style={{position:'fixed',left:16,bottom:78,zIndex:70,width:62,height:62,borderRadius:17,border:'1px solid rgba(255,255,255,.34)',background:'linear-gradient(145deg,rgba(255,255,255,.24),rgba(255,255,255,.07))',backdropFilter:'blur(18px)',WebkitBackdropFilter:'blur(18px)',boxShadow:'0 8px 28px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.3)',color:'#f4e8cb',display:'grid',placeItems:'center',gap:0}}>
      <span style={{fontSize:23,lineHeight:1}}>⚙</span><small style={{fontSize:10,fontWeight:800}}>مدیریت</small>
    </button>
    {managementOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setManagementOpen(false);}}>
      <section className="mf-profile-modal" style={{maxWidth:520}}>
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · CONTROL</p><h2>مدیریت</h2></div><button onClick={()=>setManagementOpen(false)} aria-label="Close management">×</button></header>
        <div style={{padding:16}}>
          <button type="button" onClick={()=>{setMyJobsOpen(true);setManagementOpen(false);}} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:'16px 18px',borderRadius:14,border:'1px solid rgba(212,175,92,.35)',background:'linear-gradient(135deg,rgba(255,255,255,.13),rgba(255,255,255,.035))',color:'inherit',textAlign:'right',fontSize:16,fontWeight:800}}>
            <span style={{fontSize:24}}>▤</span><span>شغل من</span><span style={{marginInlineStart:'auto',opacity:.65}}>←</span>
          </button>
        </div>
      </section>
    </div>}
    {myJobsOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setMyJobsOpen(false);}}>
      <GovernmentJobsPanel onClose={()=>setMyJobsOpen(false)} />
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
    <button className="mf-chat-launcher" onClick={()=>setChatOpen(v=>!v)} aria-label={chatOpen?'Close chat':'Open chat'}><span>✉</span><small>{chatOpen?'CLOSE':'CHAT'}</small></button>
    <aside className={'mf-chat-drawer '+(chatOpen?'is-open':'')} aria-hidden={!chatOpen}>
      <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · LIVE</p><h2>CHAT</h2></div><button onClick={()=>setChatOpen(false)} aria-label="Close chat">×</button></header>
      <div className="mf-modal-tabs"><button className={chatTab==='global'?'active':''} onClick={()=>setChatTab('global')}>GLOBAL CHAT</button><button className={chatTab==='family'?'active':''} onClick={()=>setChatTab('family')}>FAMILY CHAT</button></div>
      {chatTab==='family'&&!networkFamily?<p className="mf-empty">Join a family to unlock Family Chat.</p>:<div className="mf-chat-messages">{chatMessages.map(m=><article className={'mf-chat-message '+(m.sender_id===session.user.id?'mine':'')} key={m.id}><b>{m.username}</b><p>{m.body}</p><small>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</small></article>)}{!chatMessages.length&&<p className="mf-empty">No messages yet. Start the conversation.</p>}</div>}
      <form className="mf-chat-compose" onSubmit={sendChatMessage}><input value={chatDraft} onChange={e=>setChatDraft(e.target.value)} maxLength={1000} placeholder="Write a message..." disabled={chatTab==='family'&&!networkFamily}/><button disabled={chatBusy||!chatDraft.trim()|| (chatTab==='family'&&!networkFamily)}>{chatBusy?'…':'SEND'}</button></form>
    </aside>

    {tab !== 'city' && <footer><span>NEXORA CITY © 2026</span><span>BUILD YOUR CITY. SHAPE YOUR LEGACY.</span><span>EARLY DEVELOPMENT BUILD</span></footer>}
  </main>;
}+money(walletBalance)}</b></div>
      <div style={{fontSize:11,marginTop:5,color:walletBalance!==null&&walletBalance>=selectedBusiness.capital?'#8fd2a5':'#e5b978'}}>{walletBalance===null?'وضعیت سرمایه در حال بررسی است.':walletBalance>=selectedBusiness.capital?'✓ سرمایه اولیه تأیید می‌شود.':'✕ سرمایه اولیه کافی نیست.'}</div>
      <div style={{marginTop:12,padding:10,borderRadius:9,background:'rgba(255,255,255,.035)',fontSize:11,lineHeight:1.8,opacity:.8}}><b>شرط مالکیت:</b> باید یک واحد تجاری خالی از نوع شاپ در املاک خود داشته باشی. برای خرید واحد، روی سازه شاپ در نقشه شهر بزن و واحد موردنظر را خریداری کن.</div>
      <label style={{display:'flex',alignItems:'flex-start',gap:9,margin:'13px 0',fontSize:12,lineHeight:1.8}}><input id="storefront-accept" type="checkbox" style={{width:17,height:17,marginTop:3,accentColor:'#c9a45c'}}/><span>موارد بالا و شرایط ثبت این کسب‌وکار را قبول دارم.</span></label>
      <button type="button" disabled={busy||loading||!unitId||!businessName.trim()||walletBalance===null} onClick={async()=>{const accepted=document.getElementById('storefront-accept')?.checked;if(!accepted){setMessage('برای ثبت شغل، ابتدا پذیرش شرایط را علامت بزن.');setMessageError(true);return;}await confirm();}} style={{width:'100%',padding:12,border:0,borderRadius:10,background:busy?'#776747':'linear-gradient(135deg,#d4b36c,#96713a)',color:'#17130d',fontWeight:900,fontSize:14,opacity:busy||loading||!unitId||!businessName.trim()||walletBalance===null?0.65:1}}>
        {busy?'در حال ثبت...':'تأیید و ثبت شغل'}
      </button>
      {message&&<p role="status" style={{fontSize:12,lineHeight:1.8,color:messageError?'#e5b978':'#8fd2a5',margin:'10px 0 0'}}>{message}</p>}
    </div>
  </div>;
}

function GovernmentJobsPanel({onClose}) {
  const jobs=[
    {id:'hospital',name:'بیمارستان',salary:800,degree:'پرستاری',icon:'✚',tone:'#3d9f91',desc:'خدمات درمانی و مراقبت از شهروندان'},
    {id:'police',name:'کارمند پلیس',salary:800,degree:'افسری',icon:'★',tone:'#5b83bd',desc:'حفظ امنیت و اجرای قانون در شهر'},
    {id:'municipality',name:'کارمند شهرداری',salary:900,degree:'مدیریت',icon:'🏛',tone:'#b68b4b',desc:'مدیریت خدمات و امور شهری'},
    {id:'bank',name:'کارمند بانک',salary:700,degree:'مدیریت',icon:'▥',tone:'#8b79bd',desc:'ارائه خدمات مالی و بانکی'}
  ];
  const [selected,setSelected]=useState(()=>{try{return localStorage.getItem('mf-government-job')||'';}catch{return '';}});
  const [accepted,setAccepted]=useState(false);
  const [notice,setNotice]=useState('');
  const [saved,setSaved]=useState(false);
  useEffect(()=>{try{setSaved(Boolean(localStorage.getItem('mf-government-job')));}catch{}},[]);
  const confirm=()=>{
    if(!selected){setNotice('ابتدا یکی از مشاغل دولتی را انتخاب کن.');return;}
    if(!accepted){setNotice('برای ثبت شغل، پذیرش قوانین الزامی است.');return;}
    try{localStorage.setItem('mf-government-job',selected);}catch{}
    setSaved(true);setNotice('درخواست شغل دولتی ثبت شد.');
  };
  const active=jobs.find(j=>j.id===selected);
  return <section className="mf-profile-modal" style={{maxWidth:680,maxHeight:'90vh',overflowY:'auto'}}>
    <header className="mf-modal-head"><div><p className="eyebrow">مدیریت من ← شغل من</p><h2>شغل من</h2></div><button onClick={onClose} aria-label="Close jobs">×</button></header>
    <div style={{padding:'12px 16px 20px'}}>
      <nav style={{display:'flex',gap:8,marginBottom:16,overflowX:'auto'}}>
        <span style={{padding:'9px 14px',borderRadius:10,background:'rgba(198,158,82,.2)',border:'1px solid rgba(198,158,82,.5)',fontWeight:800,whiteSpace:'nowrap'}}>شغل دولتی</span>
        <span style={{padding:'9px 14px',borderRadius:10,background:'rgba(255,255,255,.045)',opacity:.45,whiteSpace:'nowrap'}}>شغل غیردولتی</span>
        <span style={{padding:'9px 14px',borderRadius:10,background:'rgba(255,255,255,.045)',opacity:.45,whiteSpace:'nowrap'}}>شغل غیرقانونی</span>
      </nav>
      <p style={{opacity:.72,fontSize:13,margin:'0 0 14px'}}>برای ثبت شغل دولتی، یکی از موقعیت‌های زیر را انتخاب کن.</p>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:10}}>
        {jobs.map(job=><button key={job.id} type="button" onClick={()=>{setSelected(job.id);setNotice('');}} aria-pressed={selected===job.id} style={{textAlign:'right',padding:14,borderRadius:14,border:selected===job.id?'2px solid #c9a45c':'1px solid rgba(255,255,255,.13)',background:selected===job.id?'rgba(201,164,92,.13)':'rgba(255,255,255,.045)',color:'inherit'}}>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:10}}>
            <span style={{width:52,height:52,display:'grid',placeItems:'center',borderRadius:12,background:job.tone+'28',border:'1px solid '+job.tone+'80',color:job.tone,fontSize:28}}>{job.icon}</span>
            <span><strong style={{display:'block',fontSize:16}}>{job.name}</strong><small style={{opacity:.65}}>{job.desc}</small></span>
          </div>
          <div style={{display:'grid',gap:6,fontSize:13}}>
            <span>حقوق روزانه: <b style={{color:'#d8b66d'}}>{job.salary.toLocaleString('fa-IR')} دلار</b></span>
            <span>مدرک موردنیاز: <b>{job.degree}</b></span>
            <span>امکان انتخاب شغل دوم غیردولتی: <b>دارد</b></span>
          </div>
          <div style={{marginTop:10,fontSize:12,color:selected===job.id?'#e5c77f':'#9ba4ad'}}>{selected===job.id?'✓ انتخاب‌شده':'برای انتخاب لمس کن'}</div>
        </button>)}
      </div>
      <div style={{marginTop:14,padding:13,borderRadius:12,background:'rgba(255,255,255,.045)',border:'1px solid rgba(255,255,255,.1)',fontSize:13,lineHeight:1.9}}>
        <b>شرط مدرک دانشگاهی</b>
        <p style={{margin:'4px 0 0',opacity:.75}}>مدرک رشته مرتبط باید از سامانه دانشگاهی استعلام و تأیید شود. اتصال استعلام به سامانه آموزشی در مرحله بعدی یکپارچه‌سازی می‌شود.</p>
      </div>
      <div style={{marginTop:12,padding:13,borderRadius:12,background:'rgba(180,65,65,.09)',border:'1px solid rgba(190,90,90,.24)',fontSize:13,lineHeight:1.9}}>
        <b>قانون تخلف</b>
        <p style={{margin:'4px 0 0'}}>بازیکن دارای شغل دولتی، در صورت ارتکاب سرقت، با اولین دستگیری توسط پلیس از شغل دولتی اخراج می‌شود.</p>
      </div>
      <label style={{display:'flex',alignItems:'flex-start',gap:9,margin:'16px 2px',fontSize:13,lineHeight:1.8}}>
        <input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} style={{width:18,height:18,marginTop:3,accentColor:'#c9a45c'}}/>
        <span>موارد بالا و قوانین مربوط به شغل دولتی را قبول دارم.</span>
      </label>
      {active&&<p style={{fontSize:12,opacity:.7}}>انتخاب فعلی: {active.name}{saved?' · ثبت‌شده در این مرورگر':''}</p>}
      {notice&&<p role="status" style={{fontSize:13,color:notice.includes('ثبت شد')?'#8fd2a5':'#e5b978'}}>{notice}</p>}
      <button type="button" onClick={confirm} style={{width:'100%',padding:13,border:0,borderRadius:12,background:'linear-gradient(135deg,#d4b36c,#96713a)',color:'#17130d',fontWeight:900,fontSize:15}}>تأیید و ثبت شغل</button>
      <p style={{fontSize:11,opacity:.5,margin:'10px 0 0'}}>ثبت فعلی در همین مرورگر ذخیره می‌شود؛ ثبت سراسری حساب و استعلام واقعی مدرک هنوز به سرویس سمت سرور متصل نشده است.</p>
    </div>
  </section>;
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
  const [managementOpen,setManagementOpen]=useState(false), [myJobsOpen,setMyJobsOpen]=useState(false);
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
  const [taxiDriverShareDraft,setTaxiDriverShareDraft]=useState('');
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
  const [crimeCooldowns, setCrimeCooldowns] = useState({});
  const [crimeArrests, setCrimeArrests] = useState(0);
  const [jailUntil, setJailUntil] = useState(0);
  const [criminalRecord, setCriminalRecord] = useState(false);
  const [dealerCatalog,setDealerCatalog]=useState([]), [dealerInventory,setDealerInventory]=useState([]), [dealerAccount,setDealerAccount]=useState(null), [dealerLedger,setDealerLedger]=useState([]), [dealerCategory,setDealerCategory]=useState('economy'), [dealerBusy,setDealerBusy]=useState(false);
  const [vehicleMarketListings,setVehicleMarketListings]=useState([]), [myMarketVehicles,setMyMarketVehicles]=useState([]), [vehicleMarketPrice,setVehicleMarketPrice]=useState({}), [vehicleMarketBusy,setVehicleMarketBusy]=useState(false);
  const [bankTransactions,setBankTransactions]=useState([]), [bankBusinessSummary,setBankBusinessSummary]=useState([]), [bankAdminVehicles,setBankAdminVehicles]=useState([]), [bankDebts,setBankDebts]=useState([]), [bankLoans,setBankLoans]=useState([]), [bankCollateral,setBankCollateral]=useState([]), [bankProperties,setBankProperties]=useState([]), [bankVehicles,setBankVehicles]=useState([]), [bankSettings,setBankSettings]=useState(null), [bankTreasury,setBankTreasury]=useState(null), [bankAdminLoans,setBankAdminLoans]=useState([]), [bankAdminDebts,setBankAdminDebts]=useState([]), [bankOwnedAssets,setBankOwnedAssets]=useState([]), [bankProfession,setBankProfession]=useState('taxi'), [bankAssetType,setBankAssetType]=useState('property'), [bankAssetId,setBankAssetId]=useState(''), [bankVehiclePriceId,setBankVehiclePriceId]=useState(''), [bankVehiclePrice,setBankVehiclePrice]=useState(''), [bankDebtUserId,setBankDebtUserId]=useState(''), [bankDebtAmount,setBankDebtAmount]=useState(''), [bankBusy,setBankBusy]=useState(false);
  const [taxiVehicles,setTaxiVehicles]=useState([]);
  const [taxiFleet,setTaxiFleet]=useState([]);
  const [taxiCompany,setTaxiCompany]=useState(false);
  const [taxiCompanyName,setTaxiCompanyName]=useState('');
  const [taxiTermsAccepted,setTaxiTermsAccepted]=useState(false);
  const [taxiRegistrationStatus,setTaxiRegistrationStatus]=useState(null);
  const [taxiModelDraft,setTaxiModelDraft]=useState('');
  const [taxiPlateDraft,setTaxiPlateDraft]=useState('');
  const [taxiBusy,setTaxiBusy]=useState(false);
  const [taxiContracts,setTaxiContracts]=useState([]);
  const [taxiTargetCompany,setTaxiTargetCompany]=useState('');
  const [taxiSelectedVehicle,setTaxiSelectedVehicle]=useState('');
  const [taxiDailyRent,setTaxiDailyRent]=useState('');
  const [taxiDuration,setTaxiDuration]=useState('30');
  const [taxiCompanies,setTaxiCompanies]=useState([]);
  const [taxiRideRows,setTaxiRideRows]=useState([]);
  const [taxiDrivers,setTaxiDrivers]=useState([]);
  const [taxiDriverInvites,setTaxiDriverInvites]=useState([]);
  const [taxiPendingDrivers,setTaxiPendingDrivers]=useState([]);
  const [taxiDriverMembership,setTaxiDriverMembership]=useState([]);
  const [taxiDriverDraft,setTaxiDriverDraft]=useState('');
  const [taxiLedger,setTaxiLedger]=useState([]);
  const [taxiPickup,setTaxiPickup]=useState('');
  const [taxiDestination,setTaxiDestination]=useState('');
  const [taxiSelectedCompany,setTaxiSelectedCompany]=useState('');
  const [realEstateUnits,setRealEstateUnits]=useState([]);
  const [realEstateAgents,setRealEstateAgents]=useState([]);
  const [realEstateListings,setRealEstateListings]=useState([]);
  const [realEstateLedger,setRealEstateLedger]=useState([]);
  const [realEstateUnitId,setRealEstateUnitId]=useState('');
  const [realEstateAgentId,setRealEstateAgentId]=useState('');
  const [realEstatePrice,setRealEstatePrice]=useState('');
  const [realEstateBusy,setRealEstateBusy]=useState(false);
  const [realEstateMyAgency,setRealEstateMyAgency]=useState(false);
  const [legalCases,setLegalCases]=useState([]);
  const [legalLedger,setLegalLedger]=useState([]);
  const [lawyerProgress,setLawyerProgress]=useState(null);
  const [isLawyer,setIsLawyer]=useState(false);
  const [legalDefendantId,setLegalDefendantId]=useState('');
  const [legalClaimAmount,setLegalClaimAmount]=useState('');
  const [legalSummary,setLegalSummary]=useState('');
  const [legalAwardDrafts,setLegalAwardDrafts]=useState({});
  const [legalBusy,setLegalBusy]=useState(false);
  const [isJudge,setIsJudge]=useState(false);
  const [isGunShop,setIsGunShop]=useState(false);
  const [gunShopOwnerId,setGunShopOwnerId]=useState('');
  const [isGunShopOwner,setIsGunShopOwner]=useState(false);
  const [generalShops,setGeneralShops]=useState([]);
  const [generalShopUnits,setGeneralShopUnits]=useState([]);
  const [generalShopInvites,setGeneralShopInvites]=useState([]);
  const [generalShopEmployees,setGeneralShopEmployees]=useState([]);
  const [generalShopPayroll,setGeneralShopPayroll]=useState([]);
  const [generalShopLedger,setGeneralShopLedger]=useState([]);
  const [generalShopPayments,setGeneralShopPayments]=useState([]);
  const [generalShopName,setGeneralShopName]=useState('');
  const [generalShopType,setGeneralShopType]=useState('general');
  const [generalShopUnitId,setGeneralShopUnitId]=useState('');
  const [generalShopSelected,setGeneralShopSelected]=useState('');
  const [generalShopEmployeeId,setGeneralShopEmployeeId]=useState('');
  const [generalShopFundAmount,setGeneralShopFundAmount]=useState('');
  const [generalShopLoanAssetType,setGeneralShopLoanAssetType]=useState('property');
  const [generalShopLoanAssetId,setGeneralShopLoanAssetId]=useState('');
  const [generalShopBusy,setGeneralShopBusy]=useState(false);
  const [gunCatalog,setGunCatalog]=useState([]);
  const [gunInventory,setGunInventory]=useState([]);
  const [gunEmployees,setGunEmployees]=useState([]);
  const [gunLedger,setGunLedger]=useState([]);
  const [gunProductCodeDraft,setGunProductCodeDraft]=useState('');
  const [gunPriceDraft,setGunPriceDraft]=useState('');
  const [gunStockDraft,setGunStockDraft]=useState('');
  const [gunEmployeeIdDraft,setGunEmployeeIdDraft]=useState('');
  const [gunEmployeeRoleDraft,setGunEmployeeRoleDraft]=useState('sales');
  const [gunBuyShopDraft,setGunBuyShopDraft]=useState('');
  const [gunBuyCodeDraft,setGunBuyCodeDraft]=useState('');
  const [gunBuyQtyDraft,setGunBuyQtyDraft]=useState('1');
  const [gunAdminCode,setGunAdminCode]=useState('');
  const [gunAdminName,setGunAdminName]=useState('');
  const [gunAdminMin,setGunAdminMin]=useState('');
  const [gunAdminMax,setGunAdminMax]=useState('');
  const [gunAdminReduction,setGunAdminReduction]=useState('0');
  const [gunAdminCriminal,setGunAdminCriminal]=useState(false);
  const [gunAdminStockOwner,setGunAdminStockOwner]=useState('');
  const [gunAdminStockCode,setGunAdminStockCode]=useState('');
  const [gunAdminStockQty,setGunAdminStockQty]=useState('');
  const [gunBusy,setGunBusy]=useState(false);
  const [adminCatalogCars,setAdminCatalogCars]=useState([]);
  const [adminCatalogGuns,setAdminCatalogGuns]=useState([]);
  const [adminCatalogBusy,setAdminCatalogBusy]=useState(false);
  const [adminCarId,setAdminCarId]=useState('');
  const [adminCarBrand,setAdminCarBrand]=useState('');
  const [adminCarModel,setAdminCarModel]=useState('');
  const [adminCarCategory,setAdminCarCategory]=useState('economy');
  const [adminCarPrice,setAdminCarPrice]=useState('');

  const [judgeRequests,setJudgeRequests]=useState([]);
  const [judgeAppointment,setJudgeAppointment]=useState(null);
  const [activeJudges,setActiveJudges]=useState([]);
  const [specialtyTask, setSpecialtyTask] = useState(null);
  const [claimedSpecialtyTask, setClaimedSpecialtyTask] = useState(null);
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
      try {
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
      let loadedCrimeState=null;
      if(loadedEconomyMode==='wallet'){
        const {data:crimeState,error:crimeStateError}=await supabase.rpc('get_player_crime_state_wallet_v1');
        if(crimeStateError)console.warn('Crime state:',crimeStateError.message); else loadedCrimeState=crimeState;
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
        if (loadedEconomyMode==='wallet' && loadedCrimeState){
          setCrimeCooldowns(loadedCrimeState.cooldowns||{});
          setCrimeArrests(Number(loadedCrimeState.arrests)||0);
          const op=loadedCrimeState.active_operation;
          if(op)setActiveJob({id:'crime-'+op.crime_type,title:op.title,crimeType:op.crime_type,alertId:op.alert_id,scene:op.scene,startedAt:Date.parse(op.started_at),endsAt:Date.parse(op.ends_at)});
          else setActiveJob(null);
        }else{
          if (data.crimeCooldowns) setCrimeCooldowns(data.crimeCooldowns);
          if (Number.isFinite(data.crimeArrests)) setCrimeArrests(data.crimeArrests);
        }
        if (Number.isFinite(data.jailUntil)) setJailUntil(data.jailUntil);
        setCriminalRecord(Boolean(data.criminalRecord));
        if (Array.isArray(data.familyMembers)) setFamilyMembers(data.familyMembers);
        if (Number.isFinite(data.incomeCollectedAt)) setIncomeCollectedAt(data.incomeCollectedAt);
      }
      setSaveReady(true);
      } catch (loadError) {
        console.error('Player initialization failed:', loadError);
        setProfile(current => current ?? {
          username: user.user_metadata?.username || user.email?.split('@')[0] || 'PLAYER',
          family_name: user.user_metadata?.family_name || 'New Family',
          created_at: user.created_at
        });
        setNotice('Some player data could not be loaded. You can enter the city; please refresh later.');
        setSaveReady(true);
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }
    loadPlayer();
    return () => { cancelled = true; };
  }, [session?.user?.id]);

  async function loadResidentialUnits(buildingId) {
    setResidentialBusy(true);
    const {data:units,error}=await supabase.from('residential_units').select('*').eq('building_id',buildingId).order('unit_number');
    if(error){setNotice('Could not load apartment units: '+error.message);setResidentialBusy(false);return;}
    const ownerIds=[...new Set((units||[]).map(u=>u.owner_id).filter(Boolean))];
    const unitIds=(units||[]).map(u=>u.id);
    let profilesById={},officeByUnit={},shopByUnit={};
    const [ownersResult,officesResult,shopsResult]=await Promise.all([
      ownerIds.length?supabase.from('profiles').select('id,username').in('id',ownerIds):Promise.resolve({data:[]}),
      unitIds.length?supabase.from('player_commercial_offices').select('unit_id,office_type,status').in('unit_id',unitIds).eq('status','active'):Promise.resolve({data:[]}),
      unitIds.length?supabase.from('player_general_shops').select('unit_id,shop_name,status').in('unit_id',unitIds).neq('status','closed'):Promise.resolve({data:[]})
    ]);
    if(ownersResult.error||officesResult.error||shopsResult.error){setNotice('Could not load property business details.');setResidentialBusy(false);return;}
    profilesById=Object.fromEntries((ownersResult.data||[]).map(p=>[p.id,p.username]));
    officeByUnit=Object.fromEntries((officesResult.data||[]).map(o=>[o.unit_id,o]));
    shopByUnit=Object.fromEntries((shopsResult.data||[]).map(shop=>[shop.unit_id,shop]));
    const officeNames={general:'GENERAL BUSINESS',real_estate:'REAL ESTATE AGENCY',taxi:'TAXI COMPANY',lawyer:'LAW OFFICE',judge:'JUDICIAL OFFICE',gun_shop:'GUN SHOP'};
    setResidentialUnits((units||[]).map(u=>({...u,
      owner_username:u.owner_id?(profilesById[u.owner_id]||'PLAYER'):null,
      business_label:shopByUnit[u.id]?.shop_name||(officeByUnit[u.id]?officeNames[officeByUnit[u.id].office_type]||'REGISTERED BUSINESS':null)
    })));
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
    if(economyMode!=='wallet' && cash < Number(unit.price)){setNotice('Not enough cash to buy this property.');return;}
    setResidentialBusy(true);
    const purchaseRpc=unit.property_use==='shop'?'purchase_city_shop_wallet_v1':'purchase_residential_unit_wallet_v1';
    const {data,error}=economyMode==='wallet'
      ? await supabase.rpc(purchaseRpc,{p_unit_id:unit.id,p_request_id:crypto.randomUUID()})
      : await supabase.rpc('purchase_residential_unit',{p_unit_id:unit.id});
    if(error){
      const message=error.message.includes('UNIT_ALREADY_SOLD')?'This property has just been purchased by another player.':
        error.message.includes('NOT_ENOUGH_CASH')?'Not enough cash to buy this property.':
        error.message.includes('NOT_A_CITY_SHOP')?'This shop is not available for purchase.':error.message;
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
      const save_data = { cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord };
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
  }, [session?.user?.id, saveReady, economyMode, cash, respect, buildings, landPlots, territories, territoryOperation, pendingRaid, activeFamilyBattle, selectedBattleMembers, battleHistory, tab, activeJob, familyMembers, incomeCollectedAt, crimeCooldowns, crimeArrests, jailUntil, criminalRecord]);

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
    supabase.from('taxi_economy_settings').select('daily_base_per_active_taxi,completed_ride_fare,driver_share_percent').eq('singleton',true).maybeSingle()
      .then(({data})=>{if(alive&&data){setTaxiDailyBaseDraft(data.daily_base_per_active_taxi==null?'':String(data.daily_base_per_active_taxi));setTaxiRideFareDraft(data.completed_ride_fare==null?'':String(data.completed_ride_fare));setTaxiDriverShareDraft(data.driver_share_percent==null?'':String(data.driver_share_percent));}});
    return ()=>{alive=false;};
  },[session?.user?.id,isCityAdmin]);

  async function saveTaxiRates(){
    if(!isCityAdmin||inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''||taxiDriverShareDraft.trim()==='')return;
    const base=Number(taxiDailyBaseDraft),fare=Number(taxiRideFareDraft),driverShare=Number(taxiDriverShareDraft);
    if(!Number.isSafeInteger(base)||base<0||!Number.isSafeInteger(fare)||fare<0||!Number.isFinite(driverShare)||driverShare<0||driverShare>100){setTaxiRateMessage('Enter valid non-negative rates and a driver share from 0 to 100%.');return;}
    setInflationBusy(true);setTaxiRateMessage('');
    const {error}=await supabase.rpc('admin_set_taxi_economy_v2',{p_daily_base:base,p_ride_fare:fare,p_driver_share_percent:driverShare});
    setInflationBusy(false);setTaxiRateMessage(error?error.message:'Taxi economy rates saved. Ride revenue is now split between the driver and company.');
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
  async function claimJob() {
    if (!activeJob || Date.now() < activeJob.endsAt) return;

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
      }else{
        setCash(v=>v+crime.reward);setRespect(v=>v+crime.respect);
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

  async function loadGeneralShopDashboard(){
    if(!session?.user?.id)return;
    const [{data:shops,error:shopError},{data:employees},{data:invites},{data:ownedUnits},{data:ownedProperties},{data:vehicles}]=await Promise.all([
      supabase.from('player_general_shops').select('*,unit:residential_units(unit_number,price)').order('created_at',{ascending:false}),
      supabase.from('player_general_shop_employees').select('*').order('invited_at',{ascending:false}),
      supabase.from('player_general_shop_employees').select('*,shop:player_general_shops(id,shop_name,owner_id)').eq('employee_id',session.user.id).eq('status','invited'),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use,building:residential_buildings(building_type,name)').eq('owner_id',session.user.id).eq('property_use','shop'),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',session.user.id),
      supabase.from('player_vehicles').select('id,make_model,plate,base_price').eq('owner_id',session.user.id).eq('status','available')
    ]);
    if(shopError){setNotice(shopError.message);return;}
    setGeneralShops(shops||[]);setGeneralShopEmployees(employees||[]);setGeneralShopInvites(invites||[]);setGeneralShopUnits(ownedUnits||[]);
    const mine=(shops||[]).filter(x=>x.owner_id===session.user.id);const ids=mine.map(x=>x.id);
    const [{data:pay},{data:ledger},{data:myPayments},{data:shopPayments}]=await Promise.all([
      ids.length?supabase.from('player_general_shop_payroll').select('*').in('shop_id',ids).order('payroll_date',{ascending:false}).limit(30):Promise.resolve({data:[]}),
      ids.length?supabase.from('player_general_shop_ledger').select('*').in('shop_id',ids).order('created_at',{ascending:false}).limit(50):Promise.resolve({data:[]}),
      supabase.from('player_general_shop_payments').select('*,shop:player_general_shops(shop_name)').eq('payee_id',session.user.id).order('payroll_date',{ascending:false}).limit(20),
      ids.length?supabase.from('player_general_shop_payments').select('*').in('shop_id',ids).order('payroll_date',{ascending:false}).limit(100):Promise.resolve({data:[]})
    ]);
    setGeneralShopPayroll(pay||[]);setGeneralShopLedger(ledger||[]);
    const paymentMap=new Map();[...(myPayments||[]),...(shopPayments||[])].forEach(p=>paymentMap.set(p.id,p));setGeneralShopPayments([...paymentMap.values()]);
    if(!generalShopSelected&&mine.length)setGeneralShopSelected(mine[0].id);
    setBankProperties(ownedProperties||[]);setBankVehicles(vehicles||[]);
  }
  async function createGeneralShop(){
    if(!generalShopUnitId||!generalShopName.trim())return;
    setGeneralShopBusy(true);const {data,error}=await supabase.rpc('register_general_shop_v1',{p_unit_id:generalShopUnitId,p_shop_name:generalShopName.trim(),p_shop_type:generalShopType});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopName('');setGeneralShopUnitId('');setGeneralShopSelected(data.shop_id);setNotice('Shop registered successfully.');await loadGeneralShopDashboard();
  }
  async function inviteGeneralShopEmployee(){
    if(!generalShopSelected||!generalShopEmployeeId.trim())return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('invite_general_shop_employee_v1',{p_shop_id:generalShopSelected,p_employee_id:generalShopEmployeeId.trim()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopEmployeeId('');setNotice('Invitation sent. Hiring fee: $300.');await loadGeneralShopDashboard();
  }
  async function respondGeneralShopInvite(inviteId,accept){
    setGeneralShopBusy(true);const {error}=await supabase.rpc('respond_general_shop_invite_v1',{p_invite_id:inviteId,p_accept:accept});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice(accept?'You joined the shop.':'Invitation declined.');await loadGeneralShopDashboard();
  }
  async function leaveGeneralShop(shopId){
    setGeneralShopBusy(true);const {error}=await supabase.rpc('leave_general_shop_v1',{p_shop_id:shopId});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice('You left the shop.');await loadGeneralShopDashboard();
  }
  async function fundGeneralShop(){
    const amount=Number(generalShopFundAmount);if(!generalShopSelected||!Number.isSafeInteger(amount)||amount<=0)return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('fund_general_shop_v1',{p_shop_id:generalShopSelected,p_amount:amount,p_request_id:crypto.randomUUID()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setGeneralShopFundAmount('');setNotice('Shop treasury funded.');await loadGeneralShopDashboard();
  }
  async function settleGeneralShopArrears(){
    if(!generalShopSelected)return;
    setGeneralShopBusy(true);
    const {data,error}=await supabase.rpc('settle_general_shop_arrears_v1',{p_shop_id:generalShopSelected,p_request_id:crypto.randomUUID()});
    setGeneralShopBusy(false);
    if(error){setNotice('Wage settlement failed: '+error.message);return;}
    setNotice('Wage arrears processed. Outstanding: '+Number(data?.outstanding_debt||0).toLocaleString('en-US')+' · Status: '+String(data?.shop_status||'unknown').toUpperCase());
    await loadGeneralShopDashboard();
    await loadBankDashboard();
  }
  async function requestGeneralShopLoan(){
    if(!generalShopSelected||!generalShopLoanAssetId)return;
    setGeneralShopBusy(true);const {error}=await supabase.rpc('request_general_shop_loan_v1',{p_shop_id:generalShopSelected,p_asset_type:generalShopLoanAssetType,p_asset_id:generalShopLoanAssetId,p_request_id:crypto.randomUUID()});setGeneralShopBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Bank loan approved and transferred to shop treasury.');await loadGeneralShopDashboard();
  }
  async function loadGunShopDashboard(){
    if(!session?.user?.id)return;
    const [{data:catalog},{data:inventory},{data:employees},{data:office},{data:ledger}]=await Promise.all([
      supabase.from('gun_shop_catalog').select('*').eq('active',true).order('display_name'),
      supabase.from('gun_shop_inventory').select('*,catalog:gun_shop_catalog(*)').order('updated_at',{ascending:false}),
      supabase.from('gun_shop_employees').select('*').or('shop_owner.eq.'+session.user.id+',employee_id.eq.'+session.user.id).order('invited_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,created_at,metadata').eq('user_id',session.user.id).eq('reference_type','gun_shop_purchase').order('created_at',{ascending:false})
    ]);
    setGunCatalog(catalog||[]);setGunInventory(inventory||[]);setGunEmployees(employees||[]);setGunLedger(ledger||[]);const ownShop=office?.office_type==='gun_shop';const employeeShop=(employees||[]).find(e=>e.employee_id===session.user.id&&e.status==='active');setIsGunShop(ownShop||Boolean(employeeShop));setIsGunShopOwner(ownShop);setGunShopOwnerId(ownShop?session.user.id:(employeeShop?.shop_owner||''));
  }
  async function registerGunShop(){
    setGunBusy(true);const {error}=await supabase.rpc('register_gun_shop_v1');setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Gun shop registered. Ask city administration to seed approved catalogue stock.');await loadGunShopDashboard();
  }
  async function setGunShopPrice(){
    const price=Number(gunPriceDraft);if(!gunProductCodeDraft||!Number.isSafeInteger(price)||price<=0)return;
    setGunBusy(true);const {error}=await supabase.rpc('owner_set_gun_shop_price_v1',{p_product_code:gunProductCodeDraft,p_price:price});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Shop price updated.');await loadGunShopDashboard();
  }
  async function removeGunEmployee(employeeId){
    setGunBusy(true);const {error}=await supabase.rpc('remove_gun_shop_employee_v1',{p_employee_id:employeeId});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Employee access removed.');await loadGunShopDashboard();
  }
  async function inviteGunEmployee(){
    if(!gunEmployeeIdDraft.trim())return;setGunBusy(true);
    const {error}=await supabase.rpc('invite_gun_shop_employee_v1',{p_employee_id:gunEmployeeIdDraft.trim(),p_role:gunEmployeeRoleDraft});setGunBusy(false);
    if(error){setNotice(error.message);return;}setGunEmployeeIdDraft('');setNotice('Employee invitation sent.');await loadGunShopDashboard();
  }
  async function respondGunInvite(id,accept){
    setGunBusy(true);const {error}=await supabase.rpc('respond_gun_shop_employee_invite_v1',{p_invite_id:id,p_accept:accept});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice(accept?'Employee invitation accepted.':'Employee invitation declined.');await loadGunShopDashboard();
  }
  async function acceptGunInvite(id){return respondGunInvite(id,true);}
  async function leaveGunShop(){
    setGunBusy(true);const {error}=await supabase.rpc('leave_gun_shop_v1');setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('You left the gun shop.');await loadGunShopDashboard();
  }
  async function buyGunProduct(shopOwner=gunBuyShopDraft,productCode=gunBuyCodeDraft){
    const qty=Number(gunBuyQtyDraft);if(!shopOwner||!productCode||!Number.isInteger(qty)||qty<1)return;
    setGunBusy(true);const {data,error}=await supabase.rpc('buy_gun_shop_product_v1',{p_shop_owner:shopOwner,p_product_code:productCode,p_quantity:qty,p_request_id:crypto.randomUUID()});setGunBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.buyer_balance)))setCash(Number(data.buyer_balance));setNotice('Purchase complete. '+qty+' item(s) added to your inventory.');await loadGunShopDashboard();
  }
  async function adminSaveGunCatalog(){
    const min=Number(gunAdminMin),max=Number(gunAdminMax),reduction=Number(gunAdminReduction);
    if(!gunAdminCode.trim()||!gunAdminName.trim()||!Number.isSafeInteger(min)||!Number.isSafeInteger(max)||!Number.isInteger(reduction))return;
    setGunBusy(true);const {error}=await supabase.rpc('admin_set_gun_shop_catalog_item_v1',{p_code:gunAdminCode.trim(),p_name:gunAdminName.trim(),p_min_price:min,p_max_price:max,p_criminal_only:gunAdminCriminal,p_mission_reduction_seconds:reduction});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Gun shop catalogue item saved.');await loadGunShopDashboard();await loadAdminBusinessCatalogs();
  }

  async function loadAdminBusinessCatalogs(){
    setAdminCatalogBusy(true);
    const {data,error}=await supabase.rpc('admin_get_business_catalogs_v1');
    setAdminCatalogBusy(false);
    if(error){setNotice('Could not load business catalogs: '+error.message);return;}
    setAdminCatalogCars(data?.cars||[]);setAdminCatalogGuns(data?.guns||[]);
  }
  async function adminSaveCarCatalogItem(){
    const price=Number(adminCarPrice);
    if(!adminCarId.trim()||!adminCarBrand.trim()||!adminCarModel.trim()||!Number.isSafeInteger(price)||price<=0)return;
    setAdminCatalogBusy(true);
    const {error}=await supabase.rpc('admin_upsert_car_dealer_catalog_item_v1',{
      p_id:adminCarId.trim(),p_brand:adminCarBrand.trim(),p_model:adminCarModel.trim(),
      p_category:adminCarCategory,p_purchase_price:price,p_active:true
    });
    setAdminCatalogBusy(false);
    if(error){setNotice('Vehicle catalog save failed: '+error.message);return;}
    setNotice('Vehicle catalog item saved.');
    setAdminCarId('');setAdminCarBrand('');setAdminCarModel('');setAdminCarPrice('');
    await loadAdminBusinessCatalogs();await loadCarDealerDashboard();
  }
  async function adminToggleCatalogItem(kind,item){
    setAdminCatalogBusy(true);
    const {error}=kind==='car'
      ?await supabase.rpc('admin_set_car_dealer_catalog_active_v1',{p_id:item.id,p_active:!item.active})
      :await supabase.rpc('admin_set_gun_shop_catalog_active_v1',{p_product_code:item.product_code,p_active:!item.active});
    setAdminCatalogBusy(false);
    if(error){setNotice('Catalog update failed: '+error.message);return;}
    setNotice('Catalog status updated.');
    await loadAdminBusinessCatalogs();await loadCarDealerDashboard();await loadGunShopDashboard();
  }
  async function adminGrantGunStock(){
    const qty=Number(gunAdminStockQty);if(!gunAdminStockOwner.trim()||!gunAdminStockCode||!Number.isInteger(qty)||qty<0)return;
    setGunBusy(true);const {error}=await supabase.rpc('admin_grant_gun_shop_stock_v1',{p_shop_owner:gunAdminStockOwner.trim(),p_product_code:gunAdminStockCode,p_stock:qty});setGunBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Shop inventory stock updated.');await loadGunShopDashboard();
  }

  async function loadLegalDashboard(){
    if(!session?.user?.id)return;
    const [{data:cases},{data:progress},{data:office},{data:requests},{data:appointment},{data:judges},{data:ledger}]=await Promise.all([
      supabase.from('legal_cases').select('*').order('created_at',{ascending:false}),
      supabase.from('player_lawyer_progress').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',session.user.id).eq('status','active').maybeSingle(),
      supabase.from('judge_appointment_requests').select('*').order('requested_at',{ascending:false}),
      supabase.from('player_judicial_appointments').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('player_judicial_appointments').select('*').eq('status','active'),
      supabase.from('wallet_transactions').select('amount,metadata,reference_type').eq('user_id',session.user.id).eq('reference_type','legal_case')
    ]);
    setLegalCases(cases||[]);setLawyerProgress(progress||null);setIsLawyer(office?.office_type==='lawyer');setJudgeRequests(requests||[]);setJudgeAppointment(appointment||null);setIsJudge(appointment?.status==='active');setActiveJudges(judges||[]);setLegalLedger(ledger||[]);
  }
  async function registerLawyer(){
    setLegalBusy(true);const {error}=await supabase.rpc('register_lawyer_v1');setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Lawyer practice activated. You can now review eligible complaints.');await loadLegalDashboard();
  }
  async function fileLegalComplaint(){
    const amount=Number(legalClaimAmount);
    if(!legalDefendantId.trim()||!Number.isSafeInteger(amount)||amount<=0||legalSummary.trim().length<10)return;
    setLegalBusy(true);
    const {error}=await supabase.rpc('file_legal_complaint_v1',{p_defendant_id:legalDefendantId.trim(),p_claim_amount:amount,p_summary:legalSummary.trim(),p_request_id:crypto.randomUUID()});
    setLegalBusy(false);
    if(error){setNotice(error.message);return;}
    setLegalDefendantId('');setLegalClaimAmount('');setLegalSummary('');setNotice('Complaint filed and added to the case register.');await loadLegalDashboard();
  }
  async function acceptLegalCase(caseId){
    setLegalBusy(true);const {error}=await supabase.rpc('accept_lawyer_case_v1',{p_case_id:caseId});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Case accepted under the 30% success-fee contract.');await loadLegalDashboard();
  }
  async function submitJudgeRequest(){
    setLegalBusy(true);const {error}=await supabase.rpc('submit_judge_appointment_request_v1');setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Judge appointment request submitted for root-admin review.');await loadLegalDashboard();
  }
  async function reviewJudgeRequest(id,approve){
    setLegalBusy(true);const {error}=await supabase.rpc('admin_review_judge_appointment_v1',{p_request_id:id,p_approve:approve,p_note:''});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice(approve?'Judge appointment approved; lawyer practice suspended.':'Judge appointment request rejected.');await loadLegalDashboard();
  }
  async function revokeJudge(userId){
    setLegalBusy(true);const {error}=await supabase.rpc('admin_revoke_judicial_appointment_v1',{p_user_id:userId,p_note:'Administrative review'});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Judicial appointment revoked.');await loadLegalDashboard();
  }

  async function decideLegalCase(caseId,approved){
    const amount=approved?Number(legalAwardDrafts[caseId]||0):0;
    if(approved&&(!Number.isSafeInteger(amount)||amount<=0))return;
    setLegalBusy(true);const {error}=await supabase.rpc('admin_decide_legal_case_v1',{p_case_id:caseId,p_award_amount:amount,p_approve:approved});setLegalBusy(false);
    if(error){setNotice(error.message);return;}setNotice(approved?'Ruling recorded and award distributed atomically.':'Complaint rejected and closed.');await loadLegalDashboard();
  }

  async function loadRealEstateDashboard(){
    if(!session?.user?.id)return;
    const userId=session.user.id;
    const [unitsResult,agentsResult,listingsResult,officeResult,ledgerResult]=await Promise.all([
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',userId).order('unit_number').limit(200),
      supabase.from('player_commercial_offices').select('user_id,unit_id').eq('office_type','real_estate').eq('status','active').limit(200),
      supabase.from('real_estate_mandates').select('*,unit:residential_units(id,unit_number,floor_number,building_id,property_use,owner_id,price,building:residential_buildings(name,neighborhood,building_type))').order('created_at',{ascending:false}).limit(200),
      supabase.from('player_commercial_offices').select('office_type,status').eq('user_id',userId).eq('status','active').maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,reference_id,metadata,created_at,idempotency_key').eq('user_id',userId).eq('reference_type','real_estate_mandate').order('created_at',{ascending:false}).limit(200)
    ]);
    const loadError=[unitsResult,agentsResult,listingsResult,officeResult,ledgerResult].find(result=>result.error)?.error;
    if(loadError){setNotice('Could not load real-estate data: '+loadError.message);return;}
    setRealEstateUnits(unitsResult.data||[]);
    setRealEstateAgents(agentsResult.data||[]);
    setRealEstateListings(listingsResult.data||[]);
    setRealEstateMyAgency(officeResult.data?.office_type==='real_estate');
    setRealEstateLedger(ledgerResult.data||[]);
  }
  async function registerRealEstateAgency(){
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('register_real_estate_agent_v1');
    setRealEstateBusy(false);
    if(error){setNotice('Agency registration failed: '+error.message);return;}
    setNotice('Your commercial office is now registered as a real-estate agency.');
    await loadRealEstateDashboard();
  }
  async function grantRealEstateMandate(){
    const askingPrice=Number(realEstatePrice);
    if(!realEstateUnitId||!realEstateAgentId||!Number.isSafeInteger(askingPrice)||askingPrice<=0)return;
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('grant_real_estate_mandate_v1',{
      p_unit_id:realEstateUnitId,p_agent_id:realEstateAgentId,
      p_asking_price:askingPrice,p_request_id:crypto.randomUUID()
    });
    setRealEstateBusy(false);
    if(error){setNotice('Property mandate failed: '+error.message);return;}
    setRealEstateUnitId('');setRealEstateAgentId('');setRealEstatePrice('');
    setNotice('Exclusive sale mandate published to the city property market.');
    await loadRealEstateDashboard();
  }
  async function revokeRealEstateMandate(mandateId){
    if(!mandateId||realEstateBusy)return;
    setRealEstateBusy(true);
    const {error}=await supabase.rpc('revoke_real_estate_mandate_v1',{p_mandate_id:mandateId});
    setRealEstateBusy(false);
    if(error){setNotice('Mandate cancellation failed: '+error.message);return;}
    setNotice('Property mandate revoked. The property remains in your ownership.');
    await loadRealEstateDashboard();
  }
  async function buyRealEstateListing(mandateId){
    if(!mandateId||realEstateBusy)return;
    setRealEstateBusy(true);
    const {data,error}=await supabase.rpc('buy_real_estate_listing_v1',{
      p_mandate_id:mandateId,p_request_id:crypto.randomUUID()
    });
    setRealEstateBusy(false);
    if(error){setNotice('Property purchase failed: '+error.message);await loadRealEstateDashboard();return;}
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Property purchased successfully. Ownership and the seller/agency payments have been updated.');
    await loadRealEstateDashboard();
  }
  async function loadTaxiDashboard(){
    if(!session?.user?.id)return;
    const userId=session.user.id;
    const [vehiclesResult,fleetResult,officeResult,contractsResult,companiesResult,ridesResult,driversResult,ledgerResult,registrationResult]=await Promise.all([
      supabase.from('player_vehicles').select('*').eq('owner_id',userId).order('created_at',{ascending:false}),
      supabase.from('taxi_fleet').select('*,vehicle:player_vehicles(*)').eq('company_id',userId).order('added_at',{ascending:false}),
      supabase.from('player_commercial_offices').select('office_type,status,company_name').eq('user_id',userId).eq('status','active').maybeSingle(),
      supabase.from('taxi_rental_contracts').select('*,vehicle:player_vehicles(*)').or('vehicle_owner_id.eq.'+userId+',taxi_company_id.eq.'+userId).order('created_at',{ascending:false}).limit(100),
      supabase.from('player_commercial_offices').select('user_id').eq('office_type','taxi').eq('status','active'),
      supabase.from('taxi_ride_dispatch').select('*').or('company_id.eq.'+userId+',passenger_id.eq.'+userId+',driver_id.eq.'+userId).order('requested_at',{ascending:false}).limit(200),
      supabase.from('taxi_company_drivers').select('*').or('company_id.eq.'+userId+',driver_id.eq.'+userId).order('created_at',{ascending:false}).limit(100),
      supabase.from('wallet_transactions').select('amount,transaction_type,reference_type,created_at,metadata,idempotency_key').eq('user_id',userId).in('reference_type',['taxi_ride','taxi_daily_base','taxi_rental']).order('created_at',{ascending:false}).limit(200),
      supabase.rpc('get_taxi_registration_status_v1')
    ]);
    const loadError=[vehiclesResult,fleetResult,officeResult,contractsResult,companiesResult,ridesResult,driversResult,ledgerResult,registrationResult].find(result=>result.error)?.error;
    if(loadError){setNotice('Could not load taxi company data: '+loadError.message);return;}
    const vehicles=vehiclesResult.data||[],fleet=fleetResult.data||[],office=officeResult.data;
    setTaxiRegistrationStatus(registrationResult.data||null);
    if(office?.company_name)setTaxiCompanyName(office.company_name);
    const contracts=contractsResult.data||[],companies=companiesResult.data||[],rides=ridesResult.data||[],drivers=driversResult.data||[],ledger=ledgerResult.data||[];
    setTaxiVehicles(vehicles);setTaxiFleet(fleet);setTaxiCompany(office?.office_type==='taxi');setTaxiContracts(contracts);setTaxiCompanies(companies);setTaxiRideRows(rides);
    setTaxiDrivers(drivers.filter(d=>d.company_id===userId&&d.status==='active'));
    setTaxiPendingDrivers(drivers.filter(d=>d.company_id===userId&&d.status==='invited'));
    setTaxiDriverMembership(drivers.filter(d=>d.driver_id===userId&&d.status==='active'));
    setTaxiDriverInvites(drivers.filter(d=>d.driver_id===userId&&d.status==='invited'));
    setTaxiLedger(ledger);
  }
  async function loadBankDashboard(){
    if(!session?.user?.id)return;
    const [{data:debts},{data:loans},{data:collateral},{data:properties},{data:vehicles},{data:settings},{data:treasury},{data:transactions,error:transactionsError},{data:businessSummary,error:businessSummaryError}]=await Promise.all([
      supabase.from('profession_debts').select('*').eq('user_id',session.user.id).order('updated_at',{ascending:false}),
      supabase.from('bank_loans').select('*').eq('borrower_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('bank_loan_collateral').select('*').eq('owner_id',session.user.id).order('pledged_at',{ascending:false}),
      supabase.from('residential_units').select('id,unit_number,floor_number,price,property_use').eq('owner_id',session.user.id).order('unit_number'),
      supabase.from('player_vehicles').select('id,make_model,plate,base_price,status').eq('owner_id',session.user.id).order('created_at',{ascending:false}),
      supabase.from('bank_economy_settings').select('*').eq('singleton',true).maybeSingle(),
      isCityAdmin?supabase.from('bank_treasury').select('*').eq('singleton',true).maybeSingle():Promise.resolve({data:null}),
      supabase.from('wallet_transactions').select('id,transaction_type,amount,balance_after,reference_type,reference_id,metadata,created_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(100),
      supabase.from('player_business_economy_summary_v1').select('*').order('reference_type').order('transaction_type')
    ]);
    if(transactionsError||businessSummaryError){setNotice('Could not load central economy report: '+(transactionsError||businessSummaryError).message);return;}
    setBankTransactions(transactions||[]);setBankBusinessSummary(businessSummary||[]);
    setBankDebts((debts||[]).filter(d=>!String(d.profession||'').startsWith('shop:')));setBankLoans(loans||[]);setBankCollateral(collateral||[]);setBankProperties(properties||[]);setBankVehicles(vehicles||[]);setBankSettings(settings||null);setBankTreasury(treasury||null);
    if(isCityAdmin){
      const [{data:allLoans},{data:allDebts},{data:ownedAssets},{data:allVehicles}]=await Promise.all([
        supabase.from('bank_loans').select('*').order('created_at',{ascending:false}).limit(100),
        supabase.from('profession_debts').select('*').order('updated_at',{ascending:false}).limit(100),
        supabase.from('bank_owned_assets').select('*').order('acquired_at',{ascending:false}).limit(100),
        supabase.from('player_vehicles').select('id,make_model,plate,base_price').order('created_at',{ascending:false}).limit(200)
      ]);
      setBankAdminLoans(allLoans||[]);setBankAdminDebts(allDebts||[]);setBankOwnedAssets(ownedAssets||[]);setBankAdminVehicles(allVehicles||[]);
    }
  }
  async function requestBankLoan(){
    if(!bankProfession||!bankAssetId)return;
    setBankBusy(true);
    const {data,error}=await supabase.rpc('request_profession_loan_v1',{p_profession:bankProfession,p_asset_type:bankAssetType,p_asset_id:bankAssetId,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Bank loan issued: $'+Number(data.principal||0).toLocaleString('en-US')+' · repayment due in '+data.due_days+' days.');
    setBankAssetId('');await loadBankDashboard();
  }
  async function settleBankDebt(profession){
    setBankBusy(true);
    const {data,error}=await supabase.rpc('settle_profession_debt_v1',{p_profession:profession,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Debt settled: $'+Number(data.total_paid||0).toLocaleString('en-US')+' including fee.');await loadBankDashboard();
  }
  async function repayBankLoan(loanId){
    setBankBusy(true);
    const {data,error}=await supabase.rpc('repay_bank_loan_v1',{p_loan_id:loanId,p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Loan repaid. Collateral has been released.');await loadBankDashboard();
  }
  async function adminSetBankVehiclePrice(){
    const price=Number(bankVehiclePrice);
    if(!bankVehiclePriceId||!Number.isSafeInteger(price)||price<=0)return;
    setBankBusy(true);
    const {error}=await supabase.rpc('admin_set_vehicle_base_price_v1',{p_vehicle_id:bankVehiclePriceId,p_base_price:price});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Vehicle base price updated.');setBankVehiclePrice('');setBankVehiclePriceId('');await loadBankDashboard();
  }
  async function adminAddProfessionDebt(){
    const amount=Number(bankDebtAmount);
    if(!bankDebtUserId.trim()||!bankProfession||!Number.isSafeInteger(amount)||amount<=0)return;
    setBankBusy(true);
    const {error}=await supabase.rpc('admin_record_profession_debt_v1',{p_user_id:bankDebtUserId.trim(),p_profession:bankProfession,p_amount:amount,p_creditor_id:null,p_reference_type:'admin_adjustment',p_reference_id:crypto.randomUUID(),p_request_id:crypto.randomUUID()});
    setBankBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Profession debt recorded.');setBankDebtAmount('');await loadBankDashboard();
  }
  async function registerTaxiCompany(){
    if(!taxiCompanyName.trim()||!taxiTermsAccepted)return;
    setTaxiBusy(true);
    const {data,error}=await supabase.rpc('register_taxi_company_wallet_v2',{
      p_company_name:taxiCompanyName.trim(),p_request_id:crypto.randomUUID(),p_accept_terms:taxiTermsAccepted
    });
    setTaxiBusy(false);
    if(error){
      const code=String(error.message||'').match(/[A-Z_]{4,}/)?.[0]||'';
      const messages={
        TAXI_STRUCTURE_UNIT_REQUIRED:'You need to own an eligible commercial unit first.',
        MINIMUM_FIVE_OWNED_VEHICLES_REQUIRED:'At least five available vehicles must be registered to your property.',
        DRIVING_LICENSE_REQUIRED:'A valid driving licence is required.',
        INSUFFICIENT_FUNDS:'Your wallet balance is not enough for the $1,000 licence fee.',
        TERMS_NOT_ACCEPTED:'Please accept the conditions before continuing.',
        INVALID_COMPANY_NAME:'Company name must contain 2 to 40 characters.'
      };
      setNotice(messages[code]||error.message);await loadTaxiDashboard();return;
    }
    if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setTaxiCompanyName(data?.company_name||taxiCompanyName);
    setTaxiTermsAccepted(false);
    setNotice('Taxi company registered successfully. The $1,000 licence fee has been paid.');
    await loadTaxiDashboard();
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
  async function inviteTaxiDriver(){
    if(!taxiDriverDraft.trim())return;
    setTaxiBusy(true);const {error}=await supabase.rpc('invite_taxi_driver_v1',{p_driver_id:taxiDriverDraft.trim()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setTaxiDriverDraft('');setNotice('Driver invitation sent.');await loadTaxiDashboard();
  }
  async function acceptTaxiDriverInvite(id){
    setTaxiBusy(true);const {error}=await supabase.rpc('accept_taxi_driver_invite_v1',{p_invite_id:id});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Taxi driver invitation accepted.');await loadTaxiDashboard();
  }

  async function requestTaxiRide(){
    if(!taxiSelectedCompany||!taxiPickup.trim()||!taxiDestination.trim())return;
    setTaxiBusy(true);
    const {error}=await supabase.rpc('request_taxi_ride_v1',{p_company_id:taxiSelectedCompany,p_pickup:taxiPickup.trim(),p_destination:taxiDestination.trim(),p_request_id:crypto.randomUUID()});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setTaxiPickup('');setTaxiDestination('');setNotice('Taxi request sent. The company will assign an available vehicle.');await loadTaxiDashboard();
  }
  async function acceptTaxiRide(rideId,vehicleId,driverId){
    setTaxiBusy(true);const {error}=await supabase.rpc('accept_taxi_ride_v1',{p_ride_id:rideId,p_vehicle_id:vehicleId,p_driver_id:driverId});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}setNotice('Ride accepted. Complete it after the required trip duration.');await loadTaxiDashboard();
  }
  async function completeTaxiRide(rideId){
    setTaxiBusy(true);
    const {data,error}=await supabase.rpc('complete_taxi_ride_v1',{p_ride_id:rideId});
    setTaxiBusy(false);
    if(error){setNotice(error.message);return;}
    setNotice('Ride completed. Fare received: $'+Number(data.fare||0).toLocaleString('en-US'));
    await loadTaxiDashboard();
  }
  async function claimTaxiBase(){
    setTaxiBusy(true);const {data,error}=await supabase.rpc('claim_taxi_daily_base_v1',{p_request_id:crypto.randomUUID()});setTaxiBusy(false);
    if(error){setNotice(error.message);return;}if(Number.isFinite(Number(data?.balance)))setCash(Number(data.balance));
    setNotice('Daily taxi base revenue claimed: $' + Number(data.amount || 0).toLocaleString('en-US'));
  }

  async function loadVehicleMarket(){
    if(!session?.user?.id)return;
    const [listings,vehicles]=await Promise.all([
      supabase.from('player_vehicle_market_listings').select('*').eq('status','active').order('created_at',{ascending:false}).limit(100),
      supabase.from('player_vehicles').select('id,make_model,plate,condition_percent,base_price,status').eq('owner_id',session.user.id).eq('status','available').order('created_at',{ascending:false})
    ]);
    if(listings.error||vehicles.error){setNotice('Vehicle market could not load: '+(listings.error||vehicles.error).message);return;}
    setVehicleMarketListings(listings.data||[]);setMyMarketVehicles(vehicles.data||[]);
  }
  async function listMyVehicle(vehicle){
    const price=Number(vehicleMarketPrice[vehicle.id]);
    if(!Number.isSafeInteger(price)||price<=0){setNotice('Enter a valid asking price.');return;}
    setVehicleMarketBusy(true);
    const {error}=await supabase.rpc('list_player_vehicle_v1',{p_vehicle_id:vehicle.id,p_asking_price:price});
    setVehicleMarketBusy(false);
    if(error){setNotice('Vehicle listing failed: '+error.message);return;}
    setNotice(vehicle.make_model+' listed for $'+price.toLocaleString('en-US')+'.');
    await loadVehicleMarket();
  }
  async function buyMarketVehicle(listing){
    setVehicleMarketBusy(true);
    const {data,error}=await supabase.rpc('buy_player_vehicle_listing_v1',{p_listing_id:listing.id,p_request_id:crypto.randomUUID()});
    setVehicleMarketBusy(false);
    if(error){setNotice('Vehicle purchase failed: '+error.message);return;}
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
    setNotice(listing.make_model+' purchased and transferred to your garage.');
    await loadVehicleMarket();
  }
  async function cancelMarketListing(listing){
    setVehicleMarketBusy(true);
    const {error}=await supabase.rpc('cancel_player_vehicle_listing_v1',{p_listing_id:listing.id});
    setVehicleMarketBusy(false);
    if(error){setNotice('Listing cancellation failed: '+error.message);return;}
    setNotice('Vehicle listing cancelled.');
    await loadVehicleMarket();
  }
  async function loadCarDealerDashboard(){
    if(!session?.user?.id)return;
    const [catalog,inventory,account,ledger]=await Promise.all([
      supabase.from('car_dealer_catalog').select('*').eq('active',true).order('purchase_price'),
      supabase.from('car_dealer_inventory').select('*').eq('owner_id',session.user.id).order('purchased_at',{ascending:false}),
      supabase.from('car_dealer_accounts').select('*').eq('user_id',session.user.id).maybeSingle(),
      supabase.from('wallet_transactions').select('amount,transaction_type,created_at,metadata,reference_type').eq('user_id',session.user.id).in('reference_type',['car_dealer_catalog','car_dealer_inventory']).order('created_at',{ascending:false}).limit(100)
    ]);
    if(catalog.error||inventory.error||account.error||ledger.error){setNotice('Could not load showroom: '+(catalog.error||inventory.error||account.error||ledger.error).message);return;}
    setDealerCatalog(catalog.data||[]);setDealerInventory(inventory.data||[]);setDealerAccount(account.data||null);setDealerLedger(ledger.data||[]);
  }
  async function buyDealerCar(car,source){
    setDealerBusy(true);
    const {data,error}=await supabase.rpc('car_dealer_purchase_v1',{p_catalog_id:car.id,p_source:'wallet',p_request_id:crypto.randomUUID()});
    setDealerBusy(false);
    if(error){setNotice('Vehicle purchase failed: '+error.message);return;}
    setNotice(car.brand+' '+car.model+' added to your showroom. Sale price: $'+Number(data.sale_price).toLocaleString('en-US'));
    await loadCarDealerDashboard();
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
  }
  async function sellDealerCar(car){
    setDealerBusy(true);
    const {data,error}=await supabase.rpc('car_dealer_sell_v1',{p_inventory_id:car.id,p_request_id:crypto.randomUUID()});
    setDealerBusy(false);
    if(error){setNotice('Vehicle sale failed: '+error.message);return;}
    setNotice('Vehicle sold. $'+Number(data.sale_price).toLocaleString('en-US')+' deposited · Profit $'+Number(data.profit).toLocaleString('en-US'));
    if(Number.isFinite(Number(data.balance)))setCash(Number(data.balance));
    await loadCarDealerDashboard();
  }
  async function startCrime(crime){
    if(activeJob||territoryOperation||activeFamilyBattle||pendingRaid||Date.now()<jailUntil)return;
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

    <nav className="tabs game-nav">{[['city','🏠','CITY'],['empire','🏛️','EMPIRE'],['market','🏘️','HOUSING'],['territory','🚩','TERRITORY'],['family','♟️','FAMILY'],['wars','⚔️','WARS'],['rankings','🏆','RANKINGS']].map(([id,icon,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{icon}</span><small>{label}</small></button>)}</nav>
    {tab === 'city' && <section className="content-grid city-screen">
      <div className="city-panel map-full-panel">
        <div className="mf-game-hud">
          <div className="mf-profile-hud-card">
            <button type="button" className="mf-player-card profile-island-trigger" onClick={()=>{setProfileTab("profile");setProfileMessage("");setProfileOpen(true);}} aria-label="Open player profile">
              <span className="mf-player-avatar">{(profile?.username||'D').slice(0,1).toUpperCase()}</span>
              <span className="mf-player-info"><b>{profile?.username||'PLAYER'}</b><small>{networkFamily?.name||profile?.family_name||'INDEPENDENT'} · DON</small><span className="mf-level-line"><strong>PROGRESS</strong><i><em style={{width:storyObjective.progress+'%'}}/></i><small>{storyObjective.progress}%</small></span></span>
            </button>
            <button className="mf-profile-settings" aria-label="Settings" title="Settings" onClick={()=>{setProfileTab('profile');setProfileMessage('');setProfileOpen(true);}}>⚙</button>
          </div>
          <div className="mf-resource-bar">
            <div className="mf-resource cash"><span className="mf-resource-icon">💵</span><span><small>CASH</small><b>$ {cash.toLocaleString('en-US')}</b></span><button aria-label="Cash options" onClick={()=>setTab('market')}>+</button></div>
            <div className="mf-resource respect"><span className="mf-resource-icon">⭐</span><span><small>RESPECT</small><b>{respect.toLocaleString('en-US')}</b></span><button aria-label="Respect options" onClick={()=>setTab('family')}>+</button></div>
            <div className="mf-resource power"><span className="mf-resource-icon">⚡</span><span><small>POWER</small><b>{buildings.reduce((n,b)=>n+b.level*100,0).toLocaleString('en-US')}</b></span><button aria-label="Power options" onClick={()=>setTab('empire')}>+</button></div>
            <div className="mf-resource income"><span className="mf-resource-icon">📈</span><span><small>INCOME / H</small><b>$ {incomePerHour.toLocaleString('en-US')}</b></span><button aria-label="Income options" onClick={()=>setTab('empire')}>+</button></div>
          </div>
          <div className="mf-hud-actions">
            <button aria-label="Feedback and chat" title="Feedback / Chat" onClick={()=>setChatOpen(true)}>✉</button>
            <button className="mf-ranking-shortcut" onClick={()=>setTab('rankings')} aria-label="Player rankings" title="Player rankings">🏆</button>
          </div>
        </div>
        <div className="panel-heading map-heading"><div><p className="eyebrow">YOUR EMPIRE</p><h2>Little Italy District</h2></div><span className="district-tag">{isCityAdmin&&adminEditing?'ADMIN EDIT MODE':'SHARED CITY'}</span></div>
        <CityMap buildings={buildings} selected={selected} onSelect={handleMapSelect} plots={landPlots} selectedPlot={selectedPlot} onSelectPlot={handlePlotSelect} cityStructures={cityStructures} residentialBuildings={residentialBuildings} onSelectResidentialBuilding={openResidentialBuilding} adminMode={isCityAdmin&&adminEditing} onSelectCityLot={openCityEditor} onVisitCityBuilding={openSharedCityStructure} session={session} profile={profile} />
        <div className="map-legend"><span><i className="legend-gold"/> STRUCTURES</span><span><i className="legend-home"/> HOMES</span><span><i className="legend-civic"/> CIVIC</span><span><i className="legend-park"/> PARKS</span><span><i className="legend-tree"/> TREES</span><span><i className="legend-people"/> PEOPLE</span><span><i className="legend-road"/> STREETS</span><span><i className="legend-alley"/> ALLEYS</span><span><i className="legend-vehicle"/> VEHICLES</span></div>
      </div>
      <aside className={"side-panel property-sheet "+(propertyDetailsOpen?"property-sheet-open":"property-sheet-compact")}><div className="sheet-grip"/>
        {selectedResidentialBuilding ? <>
          <button className="residential-back-button" onClick={()=>{setPropertyDetailsOpen(false);setSelectedResidentialBuilding(null);setResidentialUnits([]);setShowResidentialOwners(false);}}>← BACK TO MAP</button>
          <div className="property-title"><div><p className="eyebrow">{selectedResidentialBuilding.building_type==='commercial'?'COMMERCIAL PROPERTY MARKET':'RESIDENTIAL PROPERTY MARKET'}</p><h2>{selectedResidentialBuilding.name}</h2><p className="muted">{selectedResidentialBuilding.neighborhood} · {selectedResidentialBuilding.floors} FLOORS</p></div><span className="district-tag">FOR SALE</span></div>
          <div className="detail-row"><span>{selectedResidentialBuilding.building_type==='commercial'?'SHOPS':'APARTMENTS'}</span><b>{residentialUnits.length}</b></div>
          <div className="detail-row"><span>LOCATION PRICE INDEX</span><b>×{Number(selectedResidentialBuilding.location_multiplier).toFixed(2)}</b></div>
          <button className="property-manage-toggle" onClick={()=>setShowResidentialOwners(v=>!v)}>{showResidentialOwners?"HIDE UNIT REGISTER":"SHOW UNIT OWNERS"} <span>{showResidentialOwners?"×":"↗"}</span></button>
          {showResidentialOwners && <div className="residential-unit-list">
            {residentialBusy && <p className="muted">UPDATING UNIT REGISTER...</p>}
            {residentialUnits.map(unit=><article className={"residential-unit-row "+(unit.owner_id?"unit-owned":"unit-available")} key={unit.id}>
              <div className="residential-unit-main"><b>{unit.property_use==='shop'?'SHOP':'UNIT'} {String(unit.unit_number).padStart(2,'0')}</b><small>{unit.property_use==='shop'?'COMMERCIAL SPACE': 'FLOOR '+unit.floor_number+' · APT '+unit.unit_in_floor}</small>{(unit.property_use==='commercial'||unit.property_use==='shop'||unit.business_label)&&<small className="commercial-use-tag">{unit.business_label||'COMMERCIAL SPACE'}{unit.business_label?' · REGISTERED':' · AVAILABLE FOR BUSINESS'}</small>}</div>
              <div className="residential-unit-owner"><strong>$ {Number(unit.price).toLocaleString('en-US')}</strong><small>{unit.owner_id===session.user.id?'YOUR PROPERTY':unit.owner_id?(unit.owner_username||'PLAYER'):'AVAILABLE'}</small></div>
              {unit.owner_id===session.user.id?<div className="residential-unit-actions">{selectedResidentialBuilding.building_type!=='commercial'&&unit.property_use==='residential'&&<button className="residential-buy-button office-convert-button" disabled={residentialBusy||economyMode!=='wallet'} onClick={()=>convertResidentialUnitToOffice(unit)}>CONVERT TO OFFICE</button>}<button className="residential-buy-button" disabled={residentialBusy} onClick={()=>sellResidentialUnit(unit)}>SELL</button></div>:<button className={'residential-buy-button '+(unit.owner_id?'is-owned':'')} disabled={Boolean(unit.owner_id)||residentialBusy||cash<Number(unit.price)} onClick={()=>purchaseResidentialUnit(unit)}>{unit.owner_id?'SOLD':cash<Number(unit.price)?'LOCKED':'BUY'}</button>}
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
      <p className="eyebrow">CITY PROPERTY EXCHANGE</p><h2>Property Market</h2>
      <p className="muted">Buy residential apartments and vacant commercial shop buildings. Each property can have only one owner and is visible to every player on the shared city map.</p>
      <h3 className="market-section-heading">RESIDENTIAL APARTMENTS · $10,000–$100,000</h3>
      <div className="market-grid residential-market-grid">{residentialBuildings.filter(building=>building.building_type!=='commercial').map(building=><article className="market-card residential-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">⌂</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">{building.floors} floors · {building.units_per_floor} apartments per floor</p><div className="market-stats"><span>LOCATION INDEX</span><b>×{Number(building.location_multiplier).toFixed(2)}</b></div><div className="detail-row"><span>Starting price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW APARTMENTS ↗</button></article>)}</div>
      <h3 className="market-section-heading">COMMERCIAL SHOP BUILDINGS · $20,000–$50,000</h3>
      <div className="market-grid residential-market-grid">{residentialBuildings.filter(building=>building.building_type==='commercial').map(building=><article className="market-card residential-market-card commercial-market-card" key={building.id}><div className="market-card-top"><span className="market-icon">▣</span><span className="job-type">{building.neighborhood.toUpperCase()}</span></div><h3>{building.name}</h3><p className="muted">Vacant shop · Ready for purchase</p><div className="detail-row"><span>Shop purchase price</span><b>$ {Number(building.base_unit_price).toLocaleString('en-US')}</b></div><button className="gold-button" onClick={()=>openResidentialBuilding(building)}>VIEW SHOP & BUY ↗</button></article>)}</div>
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
              <p className="inflation-preview">Configure daily base income per active taxi, the fare for each completed ride, and the share paid to the assigned driver. The remaining fare goes to the company.</p>
              <div className="inflation-config-grid"><label>DAILY BASE / TAXI<input type="number" min="0" step="1" value={taxiDailyBaseDraft} onChange={e=>setTaxiDailyBaseDraft(e.target.value)} placeholder="Not configured"/></label><label>FARE / COMPLETED RIDE<input type="number" min="0" step="1" value={taxiRideFareDraft} onChange={e=>setTaxiRideFareDraft(e.target.value)} placeholder="Not configured"/></label><label>DRIVER SHARE (%)<input type="number" min="0" max="100" step="0.1" value={taxiDriverShareDraft} onChange={e=>setTaxiDriverShareDraft(e.target.value)} placeholder="Not configured"/></label></div>
              <p className="inflation-preview">Each completed ride pays this percentage to the assigned driver; the remaining amount goes to the taxi company. The owner can also drive and receive the full fare.</p>
              <button className="gold-button" disabled={inflationBusy||taxiDailyBaseDraft.trim()===''||taxiRideFareDraft.trim()===''||taxiDriverShareDraft.trim()===''} onClick={saveTaxiRates}>{inflationBusy?'SAVING…':'SAVE TAXI RATES'}</button>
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


    <button type="button" aria-label="مدیریت" onClick={()=>setManagementOpen(true)} style={{position:'fixed',left:16,bottom:78,zIndex:70,width:62,height:62,borderRadius:17,border:'1px solid rgba(255,255,255,.34)',background:'linear-gradient(145deg,rgba(255,255,255,.24),rgba(255,255,255,.07))',backdropFilter:'blur(18px)',WebkitBackdropFilter:'blur(18px)',boxShadow:'0 8px 28px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.3)',color:'#f4e8cb',display:'grid',placeItems:'center',gap:0}}>
      <span style={{fontSize:23,lineHeight:1}}>⚙</span><small style={{fontSize:10,fontWeight:800}}>مدیریت</small>
    </button>
    {managementOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setManagementOpen(false);}}>
      <section className="mf-profile-modal" style={{maxWidth:520}}>
        <header className="mf-modal-head"><div><p className="eyebrow">NEXORA CITY · CONTROL</p><h2>مدیریت</h2></div><button onClick={()=>setManagementOpen(false)} aria-label="Close management">×</button></header>
        <div style={{padding:16}}>
          <button type="button" onClick={()=>{setMyJobsOpen(true);setManagementOpen(false);}} style={{width:'100%',display:'flex',alignItems:'center',gap:12,padding:'16px 18px',borderRadius:14,border:'1px solid rgba(212,175,92,.35)',background:'linear-gradient(135deg,rgba(255,255,255,.13),rgba(255,255,255,.035))',color:'inherit',textAlign:'right',fontSize:16,fontWeight:800}}>
            <span style={{fontSize:24}}>▤</span><span>شغل من</span><span style={{marginInlineStart:'auto',opacity:.65}}>←</span>
          </button>
        </div>
      </section>
    </div>}
    {myJobsOpen&&<div className="mf-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setMyJobsOpen(false);}}>
      <GovernmentJobsPanel onClose={()=>setMyJobsOpen(false)} />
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