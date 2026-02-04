# 🚀 WorkForce402 Deployment Instructions

## Monad Testnet Deployment Guide

Bu döküman, WorkForce402 smart contract'larını Monad Testnet'e deploy etmek için adım adım talimatları içerir.

---

## 📋 Prerequisites

### 1. Gerekli Araçlar
- [x] Node.js 18+ kurulu
- [x] Foundry kurulu (`forge --version` ile kontrol et)
- [x] Git kurulu

### 2. Testnet MON Token
Monad Testnet'te işlem yapmak için MON token'a ihtiyacın var:
1. [Monad Faucet](https://faucet.monad.xyz) adresine git
2. Cüzdan adresini gir
3. Testnet MON al

---

## 🔧 Deployment Steps

### STEP 1: Environment Setup

```powershell
# Proje dizinine git
cd C:\WorkForce402

# .env.example'dan kendi .env.local dosyanı oluştur
Copy-Item .env.example .env.local
```

### STEP 2: Configure Private Key

`.env.local` dosyasını düzenle:

```env
# Cüzdan private key'ini gir (0x prefix'i OLMADAN)
PRIVATE_KEY=your_64_character_hex_private_key_here

# RPC URL (değiştirme)
MONAD_RPC_URL=https://testnet-rpc.monad.xyz
```

⚠️ **GÜVENLİK UYARISI**: 
- Private key'ini ASLA paylaşma!
- `.env.local` dosyasını ASLA git'e commit etme!
- Sadece testnet için kullandığın cüzdanı kullan!

### STEP 3: Load Environment Variables

```powershell
# PowerShell için environment variable'ları yükle
$env:PRIVATE_KEY = (Get-Content .env.local | Select-String "PRIVATE_KEY=").Line.Split("=")[1]
$env:MONAD_RPC_URL = "https://testnet-rpc.monad.xyz"

# Kontrol et
Write-Host "Private Key Loaded: $($env:PRIVATE_KEY.Substring(0,4))****"
Write-Host "RPC URL: $env:MONAD_RPC_URL"
```

### STEP 4: Foundry Path Setup

```powershell
# Foundry'yi PATH'e ekle
$env:PATH = "$env:USERPROFILE\.foundry\bin;$env:PATH"

# Kontrol et
forge --version
```

### STEP 5: Dry Run (Simulation)

Deploy etmeden önce simülasyon yap:

```powershell
cd contracts
forge script script/Deploy.s.sol --rpc-url $env:MONAD_RPC_URL
```

Hata yoksa devam et.

### STEP 6: Real Deployment 🎯

```powershell
# GERÇEK DEPLOYMENT - Bu işlem geri alınamaz!
forge script script/Deploy.s.sol --rpc-url $env:MONAD_RPC_URL --broadcast
```

### STEP 7: Save Contract Addresses

Deployment başarılı olduğunda terminal çıktısından adresleri kopyala:

```
================================================
            DEPLOYMENT SUCCESSFUL!              
================================================

NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS=0x...
NEXT_PUBLIC_STREAM_CONTROLLER_ADDRESS=0x...
```

### STEP 8: Update Frontend Configuration

1. **`.env.local` dosyasını güncelle:**

```env
NEXT_PUBLIC_AGENT_REGISTRY_ADDRESS=0xYourAgentRegistryAddress
NEXT_PUBLIC_STREAM_CONTROLLER_ADDRESS=0xYourStreamControllerAddress
```

2. **`lib/blockchain/contracts.ts` dosyasını güncelle (opsiyonel):**

```typescript
const MONAD_TESTNET_ADDRESSES = {
  agentRegistry: "0xYourAgentRegistryAddress" as `0x${string}`,
  workforceStreamController: "0xYourStreamControllerAddress" as `0x${string}`,
};
```

### STEP 9: Restart Frontend

```powershell
cd C:\WorkForce402
npm run dev
```

---

## ✅ Verification Checklist

- [ ] Private key doğru şekilde yüklendi
- [ ] Cüzdanda yeterli testnet MON var
- [ ] Dry run başarılı oldu
- [ ] Gerçek deployment başarılı oldu
- [ ] Contract adresleri kaydedildi
- [ ] `.env.local` güncellendi
- [ ] Frontend yeniden başlatıldı
- [ ] Dashboard'da gerçek veriler görünüyor

---

## 🔍 Contract Verification (Explorer)

Deploy sonrası contract'ları explorer'da doğrula:

```
AgentRegistry: https://testnet.monad.xyz/address/YOUR_AGENT_REGISTRY_ADDRESS
StreamController: https://testnet.monad.xyz/address/YOUR_STREAM_CONTROLLER_ADDRESS
```

---

## 🐛 Troubleshooting

### "Insufficient funds" hatası
→ Faucet'ten daha fazla testnet MON al.

### "Nonce too low" hatası
→ Cüzdanı sıfırla veya bekle.

### "Transaction reverted" hatası
→ Gas limit'i artır: `--gas-limit 3000000`

### Environment variable yüklenmiyor
→ PowerShell yerine Git Bash dene:
```bash
source .env.local
export PRIVATE_KEY
```

---

## 📞 Quick Reference Commands

```powershell
# Forge path
$env:PATH = "$env:USERPROFILE\.foundry\bin;$env:PATH"

# Dry run
cd contracts
forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz

# Real deploy
forge script script/Deploy.s.sol --rpc-url https://testnet-rpc.monad.xyz --broadcast

# Check balance
cast balance YOUR_ADDRESS --rpc-url https://testnet-rpc.monad.xyz
```

---

## 🎉 Success!

Deployment başarılı olduğunda:
1. `http://localhost:3000/dashboard` adresine git
2. Cüzdanını bağla
3. Gerçek agent'ları kaydet ve kirala!

**WorkForce402 Protocol is now LIVE on Monad Testnet! 🟢**
