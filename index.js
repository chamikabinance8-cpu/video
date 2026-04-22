const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { exec } = require('child_process');
const fs = require('fs');

/**
 * 🚀 ANTI-CRASH MULTI-DOWNLOADER (FB & TIKTOK ONLY)
 * Fixed TikTok (No Watermark API) | Minimalist UI | Auto-Recovery
 */

// 1. Prevent Node.js from crashing due to unexpected errors
process.on('uncaughtException', (err) => {
    console.error('⚠️ Caught Exception:', err.message);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('⚠️ Unhandled Rejection:', reason);
});

// 2. VPS Optimized Client
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        executablePath: '/usr/bin/chromium-browser',
        headless: true,
        args: [
            '--no-sandbox', 
            '--disable-setuid-sandbox', 
            '--disable-dev-shm-usage',
            '--single-process', 
            '--no-zygote'
        ]
    }
});

const MAX_FILE_SIZE_MB = 75;
const EXEC_TIMEOUT_MS = 180000; // 3 Minutes timeout

client.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
    console.log('>>> SYSTEM: Scan QR Code to authenticate.');
});

client.on('ready', () => {
    console.log('✅ SYSTEM: Anti-Crash Bot is Online and Ready!');
});

// 3. Auto-Restart on Disconnect
client.on('disconnected', (reason) => {
    console.log('🔄 SYSTEM: Client disconnected. Auto-restarting...', reason);
    client.initialize();
});

client.on('message', async msg => {
    try {
        const text = msg.body.toLowerCase();
        
        // Strictly identify ONLY Facebook and TikTok links
        const isTikTok = text.includes('tiktok.com') || text.includes('vt.tiktok');
        const isFacebook = text.includes('facebook.com') || text.includes('fb.watch') || text.includes('fb.com');

        // SILENT IGNORE: If it's not FB or TikTok, do absolutely nothing.
        if (!isTikTok && !isFacebook) return;

        const urlRegex = /(https?:\/\/[^\s]+)/g;
        const urls = msg.body.match(urlRegex);
        if (!urls) return;

        const videoUrl = urls[0];
        
        // Minimalist Processing Message
        await msg.reply('⏳ *Processing...*');

        // --------------------------------------------------------
        // MODULE 1: TIKTOK (Watermark-Free API Method)
        // --------------------------------------------------------
        if (isTikTok) {
            try {
                // Using TikWM reliable API for TikTok
                const response = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(videoUrl)}`);
                const data = await response.json();

                if (data && data.code === 0 && data.data && data.data.play) {
                    const caption = `✨ *Done!* 🎬🔥`;
                    const media = await MessageMedia.fromUrl(data.data.play, { unsafeMime: true });
                    await client.sendMessage(msg.from, media, { caption: caption });
                } else {
                    client.sendMessage(msg.from, '❌ *Download Failed.*');
                }
            } catch (apiErr) {
                console.error('TikTok API Error:', apiErr.message);
                client.sendMessage(msg.from, '❌ *Download Failed.*');
            }
        }
        
        // --------------------------------------------------------
        // MODULE 2: FACEBOOK (yt-dlp Method)
        // --------------------------------------------------------
        else if (isFacebook) {
            const fileName = `media_${Date.now()}.mp4`;
            const ytdlpPath = '/usr/local/bin/yt-dlp';
            
            const command = `${ytdlpPath} -f "bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best" --no-warnings --user-agent "Mozilla/5.0" -o "${fileName}" "${videoUrl}"`;

            exec(command, { env: process.env, timeout: EXEC_TIMEOUT_MS }, async (error, stdout, stderr) => {
                if (error) {
                    console.error('YTDLP Error:', error.message);
                    if (fs.existsSync(fileName)) fs.unlinkSync(fileName);
                    return client.sendMessage(msg.from, '❌ *Download Failed.*'); 
                }

                try {
                    if (fs.existsSync(fileName)) {
                        const stats = fs.statSync(fileName);
                        const sizeMB = stats.size / (1024 * 1024);

                        if (sizeMB > MAX_FILE_SIZE_MB) {
                            fs.unlinkSync(fileName);
                            return client.sendMessage(msg.from, `⚠️ *File too large (Max ${MAX_FILE_SIZE_MB}MB).*`);
                        }

                        const caption = `✨ *Done!* 🎬🔥`;
                        const media = MessageMedia.fromFilePath(fileName);
                        await client.sendMessage(msg.from, media, { caption: caption });
                        
                        fs.unlinkSync(fileName);
                    }
                } catch (sendErr) {
                    console.error('Send Error:', sendErr.message);
                    client.sendMessage(msg.from, '❌ *Sending Failed.*');
                    if (fs.existsSync(fileName)) fs.unlinkSync(fileName);
                }
            });
        }
    } catch (criticalErr) {
        console.error('Critical Message Handler Error:', criticalErr.message);
        // Bot will NOT crash here. It stays alive.
    }
});

client.initialize();
