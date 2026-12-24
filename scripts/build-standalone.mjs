import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';

const root = process.cwd();

function toOptimizedDataUri(relPath, resizeArg, quality = 74) {
  const fullPath = path.join(root, relPath);
  const tmpOut = path.join('/tmp', `sw_${path.basename(relPath)}`);
  execSync(
    `convert "${fullPath}" -resize ${resizeArg} -strip -quality ${quality} "${tmpOut}"`
  );
  const b64 = fs.readFileSync(tmpOut).toString('base64');
  fs.unlinkSync(tmpOut);
  return `data:image/jpeg;base64,${b64}`;
}

async function build() {
  const result = await esbuild.build({
    entryPoints: [path.join(root, 'src/game/standalone-entry.ts')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    write: false,
  });

  let js = result.outputFiles[0].text;

  // Inline compact versions of our anime portraits and sky backdrop so the downloaded file works 100% offline
  const assets = [
    ['/src/assets/images/char_aoi_portrait_1798071498047.jpg', '200x200', 72],
    ['/src/assets/images/char_ren_portrait_1798071496600.jpg', '200x200', 72],
    ['/src/assets/images/char_kaito_portrait_1798071497717.jpg', '200x200', 72],
    ['/src/assets/images/char_mei_portrait_1798074126875.jpg', '200x200', 72],
    ['/src/assets/images/char_haru_portrait_1798074126171.jpg', '200x200', 72],
    ['/src/assets/images/char_momo_portrait_1798074128280.jpg', '200x200', 72],
    ['/src/assets/images/char_kuro_portrait_1798074125595.jpg', '200x200', 72],
    ['/src/assets/images/char_riku_portrait_1798074128829.jpg', '200x200', 72],
    ['/src/assets/images/char_zephyr_portrait_1798074897083.jpg', '200x200', 72],
    ['/src/assets/images/char_hikari_portrait_1798074898067.jpg', '200x200', 72],
    ['/src/assets/images/char_kaze_portrait_1798074898458.jpg', '200x200', 72],
    ['/src/assets/images/char_astra_portrait_1798074898741.jpg', '200x200', 72],
    ['/src/assets/images/char_hana_portrait_1798072783324.jpg', '200x200', 72],
    ['/src/assets/images/char_yumi_portrait_1798074144141.jpg', '200x200', 72],
    ['/src/assets/images/char_taro_portrait_1798074146728.jpg', '200x200', 72],
    ['/src/assets/images/char_sora_portrait_1798072781760.jpg', '200x200', 72],
    ['/src/assets/images/char_nao_portrait_1798074146750.jpg', '200x200', 72],
    ['/src/assets/images/char_akane_portrait_1798074146872.jpg', '200x200', 72],
    ['/src/assets/images/char_yuki_portrait_1798072782194.jpg', '200x200', 72],
    ['/src/assets/images/char_luna_portrait_1798074147314.jpg', '200x200', 72],
    ['/src/assets/images/hero_sky_islands_1798071499442.jpg', '960x540', 68],
  ];

  for (const [assetPath, size, q] of assets) {
    const uri = toOptimizedDataUri(assetPath.slice(1), size, q);
    js = js.split(assetPath).join(uri);
  }

  const iconDataUri = toOptimizedDataUri(
    'src/assets/images/app_icon_fullbleed_1798073281716.jpg',
    '180x180',
    82
  );

  // Prevent accidental closing script tags inside inlined JS
  js = js.replace(/<\/script>/gi, '<\\/script>');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover" />
<meta name="theme-color" content="#1268c9" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="Sora Wing" />
<link rel="icon" type="image/jpeg" href="${iconDataUri}" />
<link rel="apple-touch-icon" href="${iconDataUri}" />
<title>Sora Wing</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
  html,body,#app,.sw-wrap{width:100%;height:100dvh;overflow:hidden;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#1e74c9;user-select:none;touch-action:none}
  button{cursor:pointer;font:inherit;border:0;background:none}
  .sw-hidden{display:none!important}
  #sw-canvas{display:block;width:100%;height:100%;cursor:pointer}
  .sw-overlay{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px}
  .sw-title-bg{justify-content:space-between;overflow-y:auto;background:linear-gradient(180deg,rgba(15,23,42,.3),rgba(15,23,42,.12),rgba(15,23,42,.45))}
  .sw-modal-bg{background:rgba(15,23,42,.45);backdrop-filter:blur(6px)}
  .sw-top-util{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px}
  .sw-center{width:100%;max-width:860px;display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center}
  .sw-logo{font-size:clamp(2.4rem,6vw,3.4rem);font-weight:800;letter-spacing:-.03em;color:#fff;text-shadow:0 3px 16px rgba(15,23,42,.4)}
  .sw-sub{font-size:clamp(.88rem,1.8vw,1rem);font-weight:500;color:rgba(255,255,255,.95);text-shadow:0 2px 10px rgba(15,23,42,.45)}
  .sw-chars{width:100%;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
  .sw-char{display:flex;flex-direction:column;overflow:hidden;border-radius:16px;border:1.5px solid rgba(255,255,255,.55);background:rgba(255,255,255,.8);text-align:left;transition:transform .15s,background .15s,box-shadow .15s}
  .sw-char:hover{background:rgba(255,255,255,.95);box-shadow:0 10px 24px rgba(15,23,42,.18)}
  .sw-char.active{transform:scale(1.03);border-color:#fcd34d;background:#fff;box-shadow:0 12px 28px rgba(15,23,42,.24),0 0 0 2px rgba(252,211,77,.65)}
  .sw-char.locked{border-color:rgba(255,255,255,.35);background:rgba(15,23,42,.46);color:#fff}
  .sw-char.locked:hover{background:rgba(15,23,42,.62)}
  .sw-char-img{position:relative;aspect-ratio:1/1;width:100%;overflow:hidden;background:#bae6fd}
  .sw-char-img img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .sw-char.locked .sw-char-img img{opacity:.45;filter:grayscale(35%)}
  .sw-char-lock{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(2,6,23,.25);font-size:1.25rem;text-shadow:0 2px 6px rgba(0,0,0,.4)}
  .sw-char-info{padding:7px 9px;display:flex;flex-direction:column;gap:2px}
  .sw-char-name{font-size:.86rem;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sw-char.locked .sw-char-name{color:#fff}
  .sw-char-trait{font-size:.69rem;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sw-char.locked .sw-char-trait{color:#fde68a}
  .sw-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px}
  .sw-play-btn{height:60px;min-width:230px;padding:0 48px;border-radius:18px;background:#fcd34d;color:#0f172a;font-size:1.45rem;font-weight:900;letter-spacing:.03em;box-shadow:0 14px 34px rgba(15,23,42,.34),0 0 0 4px rgba(255,255,255,.85);transition:transform .15s,background .15s}
  .sw-play-btn:hover{background:#fde68a;transform:scale(1.04)}
  .sw-spin-btn{height:46px;padding:0 24px;border-radius:14px;background:#7c3aed;color:#fff;font-size:.94rem;font-weight:700;box-shadow:0 10px 24px rgba(15,23,42,.22);transition:transform .15s,background .15s}
  .sw-spin-btn:hover{background:#8b5cf6;transform:scale(1.02)}
  .sw-footer{font-size:.8rem;font-weight:500;color:rgba(255,255,255,.92);text-shadow:0 2px 10px rgba(15,23,42,.45);text-align:center}
  .sw-hud{position:fixed;inset:12px 14px auto 14px;z-index:20;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;pointer-events:none}
  .sw-hud-left{display:flex;flex-direction:column;gap:8px}
  .sw-hud-right{display:flex;align-items:center;gap:8px}
  .sw-pill{display:flex;align-items:center;gap:8px;border-radius:12px;background:rgba(15,23,42,.56);color:#fff;padding:7px 12px}
  .sw-hearts{color:#fda4af;font-size:1.05rem;letter-spacing:2px}
  .sw-meta{font-size:.78rem;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
  .sw-big{font-size:1.25rem;font-weight:800;font-variant-numeric:tabular-nums;line-height:1}
  .sw-sep{opacity:.4}
  .sw-star-txt{font-size:.82rem;font-weight:700;color:#fde68a;font-variant-numeric:tabular-nums}
  .sw-wind{font-size:.75rem;font-weight:700;color:#fde68a}
  .sw-bar{width:88px;height:7px;border-radius:99px;background:rgba(255,255,255,.28);overflow:hidden}
  .sw-bar-fill{height:100%;border-radius:99px;transition:width .1s}
  .sw-icon-btn{pointer-events:auto;width:40px;height:40px;border-radius:12px;background:rgba(15,23,42,.56);color:#fff;font-size:1rem;display:flex;align-items:center;justify-content:center}
  .sw-icon-btn:hover{background:rgba(15,23,42,.74)}
  .sw-biome{font-size:.78rem;font-weight:600;color:#fff;text-shadow:0 2px 8px rgba(15,23,42,.5);pointer-events:none}
  .sw-progress-wrap{position:fixed;bottom:82px;left:18px;z-index:15;display:flex;flex-direction:column;gap:6px;pointer-events:none}
  .sw-gold-fill{background:#fcd34d}
  .sw-lvl-box{width:100%;max-width:520px;display:flex;flex-direction:column;align-items:center;gap:6px}
  .sw-levels{width:100%;display:grid;grid-template-columns:34px repeat(5,minmax(0,1fr)) 34px;gap:6px}
  .sw-lvl-btn{height:48px;border-radius:12px;border:2px solid rgba(255,255,255,.5);background:rgba(255,255,255,.78);color:#0f172a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:.9rem;transition:transform .15s,background .15s}
  .sw-lvl-btn strong{line-height:1;font-weight:800}
  .sw-lvl-btn span{font-size:.62rem;color:#475569;line-height:1}
  .sw-lvl-btn .sw-mini-stars{color:#f59e0b;letter-spacing:.5px;font-size:.68rem}
  .sw-lvl-btn.active{transform:scale(1.05);border-color:#fcd34d;background:#fff;box-shadow:0 8px 18px rgba(15,23,42,.22)}
  .sw-lvl-btn.locked{cursor:not-allowed;border-color:rgba(255,255,255,.25);background:rgba(15,23,42,.3);color:rgba(255,255,255,.6)}
  .sw-level-meta{font-size:.76rem;font-weight:600;color:rgba(255,255,255,.95);text-shadow:0 2px 8px rgba(15,23,42,.45)}
  .sw-clear-stars{font-size:2.3rem;letter-spacing:6px;line-height:1}
  .sw-star-on{color:#fbbf24}.sw-star-off{color:#e2e8f0}
  .sw-stats-3{grid-template-columns:repeat(3,minmax(0,1fr))!important}
  .sw-rose{color:#e11d48}
  .sw-up-btn{position:fixed;bottom:18px;right:18px;z-index:20;height:54px;min-width:96px;padding:0 18px;border-radius:16px;background:rgba(255,255,255,.94);color:#0f172a;font-weight:900;font-size:.9rem;box-shadow:0 8px 20px rgba(15,23,42,.24);border:2px solid rgba(255,255,255,.8);touch-action:none}
  .sw-up-btn:active{transform:scale(.95);background:#bae6fd}
  .sw-dash-btn{position:fixed;bottom:18px;left:18px;z-index:20;height:54px;min-width:96px;padding:0 20px;border-radius:16px;background:rgba(15,23,42,.56);color:rgba(255,255,255,.7);font-weight:700;touch-action:none}
  .sw-dash-btn.ready{background:#fcd34d;color:#0f172a;box-shadow:0 8px 20px rgba(15,23,42,.22)}
  .sw-card{position:relative;width:100%;max-width:400px;border-radius:24px;background:rgba(255,255,255,.96);padding:24px;text-align:center;box-shadow:0 20px 48px rgba(15,23,42,.28);display:flex;flex-direction:column;gap:16px}
  .sw-wheel-modal{z-index:45}
  .sw-wheel-card{max-width:420px;align-items:center;gap:12px}
  .sw-wheel-meters{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .sw-meter{border-radius:12px;padding:7px 10px;text-align:left;border:1px solid #e2e8f0;background:#f8fafc}
  .sw-meter-green{background:#ecfdf5;border-color:#a7f3d0;color:#065f46}
  .sw-meter-green .sw-meter-bar{background:#a7f3d0}.sw-meter-green .sw-meter-fill{background:#10b981}
  .sw-meter-violet{color:#1e293b}.sw-meter-violet .sw-meter-bar{background:#e2e8f0}.sw-meter-violet .sw-meter-fill{background:#8b5cf6}
  .sw-meter-gold{background:#fffbeb;border-color:#fcd34d}.sw-meter-gold .sw-meter-fill{background:#fbbf24}
  .sw-meter-top{display:flex;justify-content:space-between;font-size:.7rem;font-weight:800;font-variant-numeric:tabular-nums;margin-bottom:4px}
  .sw-meter-bar{width:100%;height:6px;border-radius:99px;overflow:hidden}
  .sw-meter-fill{height:100%;border-radius:99px;transition:width .2s}
  .sw-luck-badge{border-radius:10px;background:#f0fdfa;border:1px solid #99f6e4;color:#115e59;font-size:.74rem;font-weight:800;padding:4px 10px}
  .sw-wheel-close{position:absolute;right:14px;top:14px;width:36px;height:36px;border-radius:10px;color:#64748b;font-size:1.15rem;display:flex;align-items:center;justify-content:center}
  .sw-wheel-close:hover{background:#f1f5f9;color:#0f172a}
  .sw-wheel-close:disabled,.sw-btn-gold:disabled,.sw-btn-soft:disabled{opacity:.45;cursor:not-allowed}
  #sw-wheel-canvas{display:block;width:280px;height:280px;margin:0 auto}
  .sw-wheel-hint{font-size:.73rem;color:#64748b;line-height:1.35;font-variant-numeric:tabular-nums}
  .sw-wheel-result{width:100%;display:flex;align-items:center;gap:12px;border-radius:16px;background:#fffbeb;border:1px solid #fde68a;padding:11px;text-align:left}
  .sw-wheel-result.miss{background:#f1f5f9;border-color:#cbd5e1}
  .sw-wheel-result.shard{background:#ecfdf5;border-color:#a7f3d0}
  .sw-wheel-result.luck{background:#f0fdfa;border-color:#99f6e4}
  .sw-wheel-result.bonus{background:#fdf2f8;border-color:#fbcfe8}
  .sw-wr-img{width:46px;height:46px;border-radius:12px;overflow:hidden;flex-shrink:0;background:#e0f2fe;display:flex;align-items:center;justify-content:center;font-size:1.35rem;font-weight:800}
  .sw-wr-img.star{background:#fcd34d;color:#0f172a}
  .sw-wr-img.miss{background:#cbd5e1;color:#334155}
  .sw-wr-img.shard{background:#10b981;color:#fff}
  .sw-wr-img.luck{background:#14b8a6;color:#fff}
  .sw-wr-img.bonus{background:#ec4899;color:#fff}
  .sw-wr-img img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .sw-wr-info{flex:1;min-width:0}
  .sw-wr-title{font-size:1rem;font-weight:800;color:#0f172a}
  .sw-wr-sub{font-size:.75rem;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sw-wr-play{flex-shrink:0;border-radius:10px;background:#fcd34d;color:#0f172a;font-size:.78rem;font-weight:800;padding:8px 14px}
  .sw-wr-play:hover{background:#fde68a}
  .sw-h2{font-size:1.65rem;font-weight:800;color:#0f172a}
  .sw-card-sub{font-size:.84rem;color:#475569;margin-top:-10px}
  .sw-record{font-size:.75rem;font-weight:700;color:#b45309;margin-bottom:-10px}
  .sw-stats{display:grid;grid-template-columns:1fr 1fr;gap:14px;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:14px 0}
  .sw-label{font-size:.74rem;color:#64748b}
  .sw-val{font-size:1.35rem;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums}
  .sw-amber{color:#d97706}
  .sw-stack{display:flex;flex-direction:column;gap:9px}
  .sw-row{display:flex;gap:10px;width:100%}
  .sw-row>*{flex:1}
  .sw-btn-gold,.sw-btn-soft,.sw-btn-ghost,.sw-btn-violet{height:46px;padding:0 14px;border-radius:12px;font-weight:700;font-size:.92rem;white-space:nowrap}
  .sw-btn-gold{background:#fcd34d;color:#0f172a}.sw-btn-gold:hover{background:#fde68a}
  .sw-btn-soft{background:#f1f5f9;color:#1e293b}.sw-btn-soft:hover{background:#e2e8f0}
  .sw-btn-ghost{color:#475569}.sw-btn-ghost:hover{background:#f1f5f9}
  .sw-btn-violet{background:#7c3aed;color:#fff}.sw-btn-violet:hover{background:#8b5cf6}
  .sw-equipped{width:100%;max-width:520px;display:flex;align-items:center;gap:12px;border-radius:18px;border:1px solid rgba(255,255,255,.65);background:rgba(255,255,255,.9);padding:9px 11px;text-align:left;box-shadow:0 12px 26px rgba(15,23,42,.18)}
  .sw-eq-img{width:54px;height:54px;border-radius:12px;overflow:hidden;flex-shrink:0;background:#bae6fd;border:2px solid #fcd34d}
  .sw-eq-img img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .sw-eq-info{flex:1;min-width:0}
  .sw-eq-top{display:flex;align-items:center;gap:6px}
  .sw-eq-name{font-size:1rem;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sw-eq-sub{font-size:.74rem;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sw-inv-btn{flex-shrink:0;height:42px;padding:0 14px;border-radius:12px;background:#0f172a;color:#fff;font-size:.82rem;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
  .sw-inv-btn:hover{background:#1e293b}
  .sw-rar{border-radius:6px;padding:2px 6px;font-size:.6rem;font-weight:800;line-height:1.1}
  .sw-rar-Starter{background:#e0f2fe;color:#075985}
  .sw-rar-Rare{background:#ede9fe;color:#5b21b6}
  .sw-rar-Epic{background:#ffedd5;color:#9a3412}
  .sw-rar-Mythic{background:#e0e7ff;color:#312e81}
  .sw-inv-modal{z-index:42;padding:12px}
  .sw-inv-card{width:100%;max-width:860px;max-height:90dvh;border-radius:24px;background:rgba(255,255,255,.97);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 56px rgba(15,23,42,.32);text-align:left}
  .sw-inv-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e2e8f0}
  .sw-inv-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:10px 18px;background:#f8fafc;border-bottom:1px solid #e2e8f0}
  .sw-tab{border-radius:10px;padding:6px 12px;font-size:.74rem;font-weight:800;background:#fff;color:#475569;border:1px solid #e2e8f0}
  .sw-tab.active{background:#0f172a;color:#fff;border-color:#0f172a}
  .sw-inv-body{display:flex;gap:14px;padding:14px 18px;overflow-y:auto;flex:1;min-height:0}
  .sw-inv-preview{width:220px;flex-shrink:0;border-radius:16px;background:#f8fafc;border:1px solid #e2e8f0;padding:12px;display:flex;flex-direction:column;gap:8px;align-self:start}
  .sw-pv-img{position:relative;aspect-ratio:1/1;width:100%;border-radius:12px;overflow:hidden;background:#bae6fd}
  .sw-pv-img img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .sw-pv-img.locked img{opacity:.55;filter:grayscale(30%)}
  .sw-pv-name{font-size:1.15rem;font-weight:800;color:#0f172a}
  .sw-pv-sub{font-size:.74rem;color:#64748b}
  .sw-pv-trait{font-size:.76rem;font-weight:700;color:#b45309}
  .sw-inv-grid{flex:1;min-width:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;align-content:start}
  .sw-tile{display:flex;flex-direction:column;overflow:hidden;border-radius:14px;border:1.5px solid #e2e8f0;background:#fff;text-align:left}
  .sw-tile.equipped{border-color:#34d399;background:#ecfdf5}
  .sw-tile.preview{border-color:#fbbf24;box-shadow:0 0 0 2px rgba(252,211,77,.65)}
  .sw-tile-img{position:relative;aspect-ratio:1/1;width:100%;overflow:hidden;background:#e0f2fe}
  .sw-tile-img img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
  .sw-tile.locked .sw-tile-img img{opacity:.48;filter:grayscale(35%)}
  .sw-tile-lock{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(2,6,23,.24);font-size:1rem}
  .sw-tile-check{position:absolute;right:5px;top:5px;width:18px;height:18px;border-radius:99px;background:#10b981;color:#fff;font-size:.65rem;font-weight:900;display:flex;align-items:center;justify-content:center}
  .sw-tile-info{padding:6px 7px;display:flex;flex-direction:column;gap:2px}
  .sw-tile-top{display:flex;align-items:center;justify-content:space-between;gap:4px}
  .sw-tile-name{font-size:.76rem;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sw-tile-sub{font-size:.64rem;color:#64748b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  @media(max-width:680px){.sw-inv-body{flex-direction:column}.sw-inv-preview{width:100%;flex-direction:row;flex-wrap:wrap;align-items:center}.sw-pv-img{width:76px;height:76px}.sw-inv-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.sw-center{gap:12px}.sw-overlay{padding:14px}}
  @media(max-width:540px){.sw-score-pill .sw-star-txt,.sw-score-pill .sw-sep:last-of-type{display:none}.sw-play-btn,.sw-spin-btn{height:46px;padding:0 24px;font-size:.98rem}}
</style>
</head>
<body>
<div id="app"></div>
<script>${js}</script>
</body>
</html>`;

  const outPath = path.join(root, 'public', 'sora-wing.html');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, 'utf8');
  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built standalone playable game: ${outPath} (${kb} KB)`);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
