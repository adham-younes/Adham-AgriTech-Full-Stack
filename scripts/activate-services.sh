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
is_placeholder() {
    local value="$1"
    [[ -z "$value" ]] && return 0
    [[ "$value" =~ ^your_ ]] && return 0
    [[ "$value" =~ ^YOUR_ ]] && return 0
    [[ "$value" =~ your-[A-Za-z0-9_\-]*-here$ ]] && return 0
    [[ "$value" =~ ^ENTER_ ]] && return 0
    [[ "$value" =~ ^REPLACE_ ]] && return 0
    return 1
}

check_env() {
    local value="${!1:-}"
    if [ -n "$value" ] && is_placeholder "$value"; then
        value=""
    fi

    if [ -n "$value" ]; then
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

# ✅ Supabase
NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

# ❌ OpenWeather (مطلوب!)
OPENWEATHER_API_KEY=YOUR_OPENWEATHER_API_KEY

# ❌ OpenAI (مطلوب!)
OPENAI_API_KEY=YOUR_OPENAI_API_KEY

# ❌ Google Earth Engine (مطلوب!)
GOOGLE_EARTH_ENGINE_API_KEY=YOUR_GOOGLE_EARTH_ENGINE_API_KEY

# ✅ Copernicus
COPERNICUS_CLIENT_ID=YOUR_COPERNICUS_CLIENT_ID
COPERNICUS_CLIENT_SECRET=YOUR_COPERNICUS_CLIENT_SECRET
COPERNICUS_USERNAME=YOUR_COPERNICUS_USERNAME

# ⚠ Infura
NEXT_PUBLIC_INFURA_API_KEY=YOUR_INFURA_API_KEY
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_PROJECT_ID
NEXT_PUBLIC_MAINNET_RPC_URL=https://mainnet.infura.io/v3/YOUR_INFURA_PROJECT_ID

# ⚠ Etherscan
NEXT_PUBLIC_ETHERSCAN_API_KEY=YOUR_ETHERSCAN_API_KEY

# ✅ Blockchain
NEXT_PUBLIC_CONTRACT_ADDRESS=YOUR_CONTRACT_ADDRESS
NEXT_PUBLIC_WALLET_ADDRESS=YOUR_WALLET_ADDRESS
NEXT_PUBLIC_NETWORK=sepolia
NEXT_PUBLIC_CHAIN_ID=11155111

# General
EMAIL=YOUR_CONTACT_EMAIL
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

    # اختبار Supabase
    local supabase_url="${NEXT_PUBLIC_SUPABASE_URL:-}"
    local supabase_key="${NEXT_PUBLIC_SUPABASE_ANON_KEY:-}"
    if [ -n "$supabase_url" ] && is_placeholder "$supabase_url"; then
        supabase_url=""
    fi
    if [ -n "$supabase_key" ] && is_placeholder "$supabase_key"; then
        supabase_key=""
    fi

    if [ -n "$supabase_url" ] && [ -n "$supabase_key" ]; then
        local normalized_url="${supabase_url%/}/rest/v1/"
        if test_api_with_headers "Supabase" "$normalized_url" "apikey: $supabase_key"; then
            results+=("Supabase: ✅")
        else
            results+=("Supabase: ❌")
        fi
    else
        results+=("Supabase: ⚠️ (غير مُعرّف)")
    fi

    # اختبار Infura
    local infura_project="${NEXT_PUBLIC_INFURA_API_KEY:-${INFURA_PROJECT_ID:-}}"
    local infura_rpc="${NEXT_PUBLIC_SEPOLIA_RPC_URL:-}"
    if [ -z "$infura_rpc" ] && [ -n "$infura_project" ]; then
        infura_rpc="https://sepolia.infura.io/v3/$infura_project"
    fi
    if [ -n "$infura_rpc" ] && ! is_placeholder "$infura_rpc"; then
        if test_api_with_body "Infura" "$infura_rpc" '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' "Content-Type: application/json"; then
            results+=("Infura: ✅")
        else
            results+=("Infura: ❌")
        fi
    else
        results+=("Infura: ⚠️ (غير مُعرّف)")
    fi

    # اختبار Etherscan
    local etherscan_key="${NEXT_PUBLIC_ETHERSCAN_API_KEY:-${ETHERSCAN_API_KEY:-}}"
    if [ -n "$etherscan_key" ] && is_placeholder "$etherscan_key"; then
        etherscan_key=""
    fi
    if [ -n "$etherscan_key" ]; then
        if test_api "Etherscan" "https://api-sepolia.etherscan.io/api?module=account&action=balance&address=0xAff150d1F86D37c13b6b764f3F62569f4fE27c89&apikey=$etherscan_key"; then
            results+=("Etherscan: ✅")
        else
            results+=("Etherscan: ❌")
        fi
    else
        results+=("Etherscan: ⚠️ (غير مُعرّف)")
    fi

    # اختبار OpenWeather (إذا كان موجوداً)
    if [ -n "$OPENWEATHER_API_KEY" ] && ! is_placeholder "$OPENWEATHER_API_KEY"; then
        if test_api "OpenWeather" "https://api.openweathermap.org/data/2.5/weather?q=Luxor,EG&appid=$OPENWEATHER_API_KEY&units=metric&lang=ar"; then
            results+=("OpenWeather: ✅")
        else
            results+=("OpenWeather: ❌")
        fi
    else
        results+=("OpenWeather: ⚠️ (غير مُعرّف)")
    fi

    # اختبار OpenAI (إذا كان موجوداً)
    if [ -n "$OPENAI_API_KEY" ] && ! is_placeholder "$OPENAI_API_KEY"; then
        if test_api_with_body "OpenAI" "https://api.openai.com/v1/chat/completions" '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"مرحباً"}],"max_tokens":10}' "Content-Type: application/json" "Authorization: Bearer $OPENAI_API_KEY"; then
            results+=("OpenAI: ✅")
        else
            results+=("OpenAI: ❌")
        fi
    else
        results+=("OpenAI: ⚠️ (غير مُعرّف)")
    fi

    # عرض النتائج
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
    print_color "3. احصل على Google Earth Engine API Key من: https://earthengine.google.com" "$YELLOW"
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