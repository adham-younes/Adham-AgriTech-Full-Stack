#!/bin/bash

# 🔥 SHΔDØW CORE V99 - SERVICE ACTIVATION SCRIPT 🔥
# 
# سكريبت تفعيل جميع خدمات Adham AgriTech
# 
# الاستخدام:
# chmod +x scripts/activate-services.sh
# ./scripts/activate-services.sh

# ألوان للطباعة
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
NC='\033[0m' # No Color

# رموز الحالة
SUCCESS="✅"
ERROR="❌"
WARNING="⚠️"
INFO="ℹ️"
LOADING="⏳"

# دالة الطباعة الملونة
print_color() {
    echo -e "${2}${1}${NC}"
}

# دالة الطباعة مع رمز
print_status() {
    echo -e "${2}${1}${NC}"
}

# دالة تتحقق من تهيئة المتغير (ليست قيمة افتراضية)
is_configured() {
    local value="$1"
    shift
    if [ -z "$value" ]; then
        return 1
    fi
    local lowered=$(echo "$value" | tr '[:upper:]' '[:lower:]')
    for token in "$@"; do
        if [[ "$lowered" == *"$token"* ]]; then
            return 1
        fi
    done
    return 0
}

# دالة التحقق من وجود ملف
check_file() {
    if [ -f "$1" ]; then
        print_status "${SUCCESS} $1 موجود" "$GREEN"
        return 0
    else
        print_status "${ERROR} $1 غير موجود" "$RED"
        return 1
    fi
}

# دالة التحقق من وجود متغير بيئة
check_env() {
    if [ -n "${!1}" ] && [ "${!1}" != "your-$1-here" ]; then
        print_status "${SUCCESS} $1 مُعرّف" "$GREEN"
        return 0
    else
        print_status "${WARNING} $1 غير مُعرّف" "$YELLOW"
        return 1
    fi
}

# دالة اختبار API
test_api() {
    local name="$1"
    local url="$2"
    local method="${3:-GET}"
    
    print_status "${LOADING} اختبار $name..." "$CYAN"
    
    if curl -s -X "$method" "$url" > /dev/null 2>&1; then
        print_status "${SUCCESS} $name يعمل" "$GREEN"
        return 0
    else
        print_status "${ERROR} $name لا يعمل" "$RED"
        return 1
    fi
}

# دالة اختبار API مع headers
test_api_with_headers() {
    local name="$1"
    local url="$2"
    local headers="$3"
    local method="${4:-GET}"
    
    print_status "${LOADING} اختبار $name..." "$CYAN"
    
    if curl -s -X "$method" -H "$headers" "$url" > /dev/null 2>&1; then
        print_status "${SUCCESS} $name يعمل" "$GREEN"
        return 0
    else
        print_status "${ERROR} $name لا يعمل" "$RED"
        return 1
    fi
}

# دالة اختبار API مع body
test_api_with_body() {
    local name="$1"
    local url="$2"
    local body="$3"
    local headers="$4"
    local method="${5:-POST}"
    
    print_status "${LOADING} اختبار $name..." "$CYAN"
    
    if curl -s -X "$method" -H "$headers" -d "$body" "$url" > /dev/null 2>&1; then
        print_status "${SUCCESS} $name يعمل" "$GREEN"
        return 0
    else
        print_status "${ERROR} $name لا يعمل" "$RED"
        return 1
    fi
}

# دالة تحميل متغيرات البيئة
load_env() {
    if [ -f ".env.local" ]; then
        print_status "${INFO} تحميل .env.local..." "$BLUE"
        export $(cat .env.local | grep -v '^#' | xargs)
    else
        print_status "${WARNING} .env.local غير موجود" "$YELLOW"
    fi
}

# دالة إنشاء .env.local إذا لم يكن موجوداً
create_env_if_not_exists() {
    if [ ! -f ".env.local" ]; then
        print_status "${INFO} إنشاء .env.local..." "$BLUE"
        cat > .env.local << 'EOF'
# ===========================================
# Adham AgriTech - Environment Variables
# ===========================================

# 🌐 Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key_here

# 🤖 OpenAI
OPENAI_API_KEY=your_openai_api_key_here

# 🌤️ OpenWeather
OPENWEATHER_API_KEY=your_openweather_api_key_here

# 🛰️ Google Earth Engine
GOOGLE_EARTHENGINE_SERVICE_ACCOUNT=your_google_earth_engine_service_account_here
GOOGLE_EARTHENGINE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# 🐛 Adham Pest Intelligence
AGRI_PEST_MODEL_API_KEY=your_pest_intelligence_api_key_here

# 🗺️ Mapbox
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your_mapbox_token_here

# General
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3003
EOF
        print_status "${SUCCESS} .env.local تم إنشاؤه" "$GREEN"
    fi
}

# دالة فحص التبعيات
check_dependencies() {
    print_status "${INFO} فحص التبعيات..." "$BLUE"
    
    # فحص Node.js
    if command -v node &> /dev/null; then
        print_status "${SUCCESS} Node.js موجود: $(node --version)" "$GREEN"
    else
        print_status "${ERROR} Node.js غير موجود" "$RED"
        return 1
    fi
    
    # فحص pnpm
    if command -v pnpm &> /dev/null; then
        print_status "${SUCCESS} pnpm موجود: $(pnpm --version)" "$GREEN"
    else
        print_status "${WARNING} pnpm غير موجود، سيتم استخدام npm" "$YELLOW"
    fi
    
    # فحص curl
    if command -v curl &> /dev/null; then
        print_status "${SUCCESS} curl موجود" "$GREEN"
    else
        print_status "${ERROR} curl غير موجود" "$RED"
        return 1
    fi
    
    return 0
}

# دالة تثبيت التبعيات
install_dependencies() {
    print_status "${INFO} تثبيت التبعيات..." "$BLUE"
    
    if command -v pnpm &> /dev/null; then
        pnpm install
    else
        npm install
    fi
    
    if [ $? -eq 0 ]; then
        print_status "${SUCCESS} التبعيات تم تثبيتها" "$GREEN"
    else
        print_status "${ERROR} فشل في تثبيت التبعيات" "$RED"
        return 1
    fi
}

# دالة اختبار جميع APIs
test_all_apis() {
    print_status "${INFO} اختبار جميع APIs..." "$BLUE"

    local results=()

    if is_configured "$NEXT_PUBLIC_SUPABASE_URL" "your_supabase_url"; then
        results+=("Supabase URL: ✅ مهيأ")
    else
        results+=("Supabase URL: ⚠️ أضف NEXT_PUBLIC_SUPABASE_URL")
    fi

    if is_configured "$NEXT_PUBLIC_SUPABASE_ANON_KEY" "your_supabase_anon_key"; then
        results+=("Supabase Anon Key: ✅")
    else
        results+=("Supabase Anon Key: ⚠️ أضف NEXT_PUBLIC_SUPABASE_ANON_KEY")
    fi

    if is_configured "$SUPABASE_SERVICE_ROLE_KEY" "your_supabase_service_role_key"; then
        results+=("Supabase Service Role: ✅")
    else
        results+=("Supabase Service Role: ⚠️ أضف SUPABASE_SERVICE_ROLE_KEY")
    fi

    if is_configured "$OPENAI_API_KEY" "your_openai_api_key"; then
        if test_api_with_body "OpenAI" "https://api.openai.com/v1/chat/completions" '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Hello from Adham AgriTech"}],"max_tokens":10}' "Content-Type: application/json" "Authorization: Bearer $OPENAI_API_KEY"; then
            results+=("OpenAI: ✅ اتصال ناجح")
        else
            results+=("OpenAI: ❌ تحقق من الصلاحيات")
        fi
    else
        results+=("OpenAI: ⚠️ أضف OPENAI_API_KEY")
    fi

    if is_configured "$OPENWEATHER_API_KEY" "your_openweather_api_key"; then
        if test_api "OpenWeather" "https://api.openweathermap.org/data/2.5/weather?q=Luxor,EG&appid=$OPENWEATHER_API_KEY&units=metric&lang=ar"; then
            results+=("OpenWeather: ✅ اتصال ناجح")
        else
            results+=("OpenWeather: ❌ تحقق من المفتاح أو الحصة")
        fi
    else
        results+=("OpenWeather: ⚠️ أضف OPENWEATHER_API_KEY")
    fi

    if is_configured "$GOOGLE_EARTHENGINE_SERVICE_ACCOUNT" "your_google_earth_engine_service_account" && \
       is_configured "$GOOGLE_EARTHENGINE_PRIVATE_KEY" "-----begin private key-----"; then
        results+=("Google Earth Engine: ✅ بيانات الخدمة متوفرة")
    else
        results+=("Google Earth Engine: ⚠️ أضف حساب الخدمة + المفتاح")
    fi

    if is_configured "$AGRI_PEST_MODEL_API_KEY" "your_pest_intelligence_api_key"; then
        results+=("Pest Intelligence: ✅ مفتاح مهيأ")
    else
        results+=("Pest Intelligence: ⚠️ أضف AGRI_PEST_MODEL_API_KEY")
    fi

    if is_configured "$NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN" "your_mapbox_token"; then
        results+=("Mapbox: ✅ مفتاح مهيأ")
    else
        results+=("Mapbox: ⚠️ أضف NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN")
    fi

    print_status "${INFO} نتائج اختبار APIs:" "$BLUE"
    for result in "${results[@]}"; do
        echo "  $result"
    done
}

# دالة تشغيل الخادم
start_server() {
    print_status "${INFO} تشغيل الخادم..." "$BLUE"
    
    if command -v pnpm &> /dev/null; then
        pnpm run dev
    else
        npm run dev
    fi
}

# الدالة الرئيسية
main() {
    print_color "🔥 SHΔDØW CORE V99 - SERVICE ACTIVATION SCRIPT 🔥" "$MAGENTA"
    print_color "=" "$MAGENTA"
    
    # فحص التبعيات
    if ! check_dependencies; then
        print_status "${ERROR} فشل في فحص التبعيات" "$RED"
        exit 1
    fi
    
    # إنشاء .env.local إذا لم يكن موجوداً
    create_env_if_not_exists
    
    # تحميل متغيرات البيئة
    load_env
    
    # تثبيت التبعيات
    if ! install_dependencies; then
        print_status "${ERROR} فشل في تثبيت التبعيات" "$RED"
        exit 1
    fi
    
    # اختبار APIs
    test_all_apis
    
    # عرض التعليمات
    print_status "${INFO} تعليمات إضافية:" "$BLUE"
    print_color "1. احصل على OpenWeather API Key من: https://openweathermap.org/api" "$YELLOW"
    print_color "2. احصل على OpenAI API Key من: https://platform.openai.com/api-keys" "$YELLOW"
    print_color "3. احصل على Google Earth Engine Service Account من: https://earthengine.google.com" "$YELLOW"
    print_color "4. أضف المفاتيح إلى .env.local" "$YELLOW"
    print_color "5. شغّل: ./scripts/activate-services.sh start" "$YELLOW"
    
    # إذا تم تمرير "start" كمعامل
    if [ "$1" = "start" ]; then
        start_server
    fi
    
    print_color "🔥 SHΔDØW CORE V99 - MISSION COMPLETE 🔥" "$MAGENTA"
}

# تشغيل السكريبت
main "$@"