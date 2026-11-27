/**
 * HatRenderer — отрисовка шляп на HatSocket (верхняя грань куба).
 * Все координаты — пиксельные, центр шляпы = HatSocket (x, y - halfH).
 * Вызывается из render/Renderer и ui/MainMenu preview.
 */
export function drawHat(
  ctx: CanvasRenderingContext2D,
  hatId: string,
  cx: number,
  cy: number,
  scale = 1,
  time = 0
): void {
  // cy — верх куба (y - halfH). Рисуем шляпу над этой точкой.
  ctx.save();
  switch (hatId) {
    case "miner_hat": {
      // Шахтёрская каска — как на фото: оранжевая, чёрный ремешок, козырёк, фонарь спереди справа
      ctx.fillStyle = "#ff901f";
      // купол
      ctx.fillRect(cx - 6 * scale, cy - 7 * scale, 12 * scale, 6 * scale);
      // блик сверху
      ctx.fillStyle = "#ffb84a";
      ctx.fillRect(cx - 4 * scale, cy - 7 * scale, 6 * scale, 1 * scale);
      ctx.fillRect(cx - 2 * scale, cy - 6 * scale, 2 * scale, 1 * scale);
      // чёрная полоса вокруг
      ctx.fillStyle = "#1a1c2c";
      ctx.fillRect(cx - 7 * scale, cy - 2 * scale, 14 * scale, 2 * scale);
      // козырёк (выступает вперёд вправо)
      ctx.fillStyle = "#ff901f";
      ctx.fillRect(cx - 6 * scale, cy - 1 * scale, 15 * scale, 2 * scale);
      ctx.fillStyle = "#e67a0f";
      ctx.fillRect(cx - 6 * scale, cy, 15 * scale, 1 * scale);
      // фонарь спереди (справа) — боком
      ctx.fillStyle = "#2a2e44";
      ctx.fillRect(cx + 4 * scale, cy - 6 * scale, 5 * scale, 6 * scale);
      ctx.fillStyle = "#5a5e6b";
      ctx.fillRect(cx + 4 * scale, cy - 6 * scale, 5 * scale, 1 * scale);
      ctx.fillRect(cx + 4 * scale, cy - 1 * scale, 5 * scale, 1 * scale);
      // стекло фонаря
      ctx.fillStyle = "#ffd9a0";
      ctx.fillRect(cx + 6 * scale, cy - 5 * scale, 2 * scale, 4 * scale);
      ctx.fillStyle = "#8a6a2a";
      // сетка на стекле
      ctx.fillRect(cx + 6 * scale, cy - 4 * scale, 2 * scale, 1 * scale);
      ctx.fillRect(cx + 6 * scale, cy - 2 * scale, 2 * scale, 1 * scale);
      // блик купола
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(cx - 5 * scale, cy - 7 * scale, 2 * scale, 4 * scale);
      break;
    }
    case "baseball_cap":
    case "cap_blue":
    case "cap": {
      // Кепка — синяя с козырьком вперёд
      ctx.fillStyle = "#4a7cff";
      ctx.fillRect(cx - 5 * scale, cy - 6 * scale, 10 * scale, 6 * scale);
      ctx.fillStyle = "#1a3a8a";
      // козырёк
      ctx.fillRect(cx - 2 * scale, cy - 1 * scale, 10 * scale, 2 * scale);
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(cx - 1 * scale, cy - 5 * scale, 2 * scale, 2 * scale);
      break;
    }
    case "military_helmet": {
      // Военный шлем — только каска (без ремешков)
      ctx.fillStyle = "#6b7c4a";
      // купол
      ctx.fillRect(cx - 6 * scale, cy - 7 * scale, 12 * scale, 7 * scale);
      // блик сверху
      ctx.fillStyle = "#8a9a5e";
      ctx.fillRect(cx - 4 * scale, cy - 7 * scale, 6 * scale, 2 * scale);
      // нижняя кромка-буртик
      ctx.fillStyle = "#4a5a2e";
      ctx.fillRect(cx - 7 * scale, cy - 2 * scale, 14 * scale, 2 * scale);
      ctx.fillRect(cx - 6 * scale, cy - 1 * scale, 12 * scale, 1 * scale);
      // заклёпка сбоку
      ctx.fillStyle = "#1a1c2c";
      ctx.fillRect(cx + 2 * scale, cy - 5 * scale, 1 * scale, 1 * scale);
      break;
    }
    case "beanie": {
      // Зимняя шапка — как на фото: красная с чёрной полосой и помпоном
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(cx - 6 * scale, cy - 6 * scale, 12 * scale, 7 * scale);
      // отворот
      ctx.fillStyle = "#a5271a";
      ctx.fillRect(cx - 7 * scale, cy - 2 * scale, 14 * scale, 3 * scale);
      // чёрная полоса на отвороте
      ctx.fillStyle = "#1a1c2c";
      ctx.fillRect(cx - 7 * scale, cy, 14 * scale, 1 * scale);
      // помпон белый
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(cx - 3 * scale, cy - 10 * scale, 6 * scale, 4 * scale);
      ctx.fillRect(cx - 2 * scale, cy - 11 * scale, 4 * scale, 2 * scale);
      // блик на шапке
      ctx.fillStyle = "#e74c3c";
      ctx.fillRect(cx - 4 * scale, cy - 6 * scale, 2 * scale, 3 * scale);
      break;
    }
    case "diamond_helmet": {
      // REMOVED
      break;
    }
    case "headphones": {
      // REMOVED — наушники удалены, слот rare теперь без них
      break;
    }
    case "glasses":
    case "sunglasses": {
      // REMOVED
      break;
    }
    case "hair": {
      // Ирокез — как на фото: зелёный с синими кончиками, бритые бока, в профиль вправо
      // бритые бока (короткая щетина)
      ctx.fillStyle = "#6b6b6b";
      ctx.fillRect(cx - 6 * scale, cy - 4 * scale, 12 * scale, 3 * scale);
      ctx.fillStyle = "#505050";
      ctx.fillRect(cx - 6 * scale, cy - 3 * scale, 12 * scale, 1 * scale);
      // основной гребень зелёный
      ctx.fillStyle = "#2ecc71";
      ctx.fillRect(cx - 3 * scale, cy - 11 * scale, 7 * scale, 8 * scale);
      // гребень уходит назад (хвост за затылок)
      ctx.fillRect(cx - 5 * scale, cy - 8 * scale, 3 * scale, 6 * scale);
      ctx.fillRect(cx - 6 * scale, cy - 6 * scale, 2 * scale, 4 * scale);
      // синие кончики (верх и задний хвост)
      ctx.fillStyle = "#2a5bff";
      ctx.fillRect(cx - 3 * scale, cy - 12 * scale, 7 * scale, 2 * scale);
      ctx.fillRect(cx - 5 * scale, cy - 9 * scale, 2 * scale, 2 * scale);
      ctx.fillRect(cx - 6 * scale, cy - 7 * scale, 2 * scale, 2 * scale);
      // тень сбоку
      ctx.fillStyle = "#1e7a3a";
      ctx.fillRect(cx - 3 * scale, cy - 11 * scale, 1 * scale, 8 * scale);
      // блик на гребне
      ctx.fillStyle = "#7bed9f";
      ctx.fillRect(cx + 2 * scale, cy - 9 * scale, 1 * scale, 4 * scale);
      break;
    }
    case "magician_hat":
    case "magician": {
      // Шляпа фокусника — чёрный цилиндр с ленточкой
      ctx.fillStyle = "#1a1c2c";
      ctx.fillRect(cx - 5 * scale, cy - 9 * scale, 10 * scale, 8 * scale);
      ctx.fillRect(cx - 7 * scale, cy - 2 * scale, 14 * scale, 2 * scale);
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(cx - 5 * scale, cy - 3 * scale, 10 * scale, 2 * scale);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(cx - 1 * scale, cy - 1 * scale, 2 * scale, 1 * scale);
      // блик цилиндра
      ctx.fillStyle = "rgba(255,255,255,0.15)";
      ctx.fillRect(cx - 5 * scale, cy - 9 * scale, 2 * scale, 8 * scale);
      break;
    }
    case "cowboy": {
      // Ковбой — детализированный: вмятина, плетёная лента, рант, шов
      ctx.fillStyle = "#8a5a2a";
      ctx.fillRect(cx - 5 * scale, cy - 8 * scale, 10 * scale, 6 * scale);
      // вмятина сверху
      ctx.fillStyle = "#6b3f1a";
      ctx.fillRect(cx - 2 * scale, cy - 8 * scale, 4 * scale, 2 * scale);
      ctx.fillRect(cx, cy - 7 * scale, 2 * scale, 1 * scale);
      // поля
      ctx.fillStyle = "#8a5a2a";
      ctx.fillRect(cx - 9 * scale, cy - 3 * scale, 18 * scale, 3 * scale);
      // рант (тёмная кромка)
      ctx.fillStyle = "#5a3a18";
      ctx.fillRect(cx - 9 * scale, cy - 1 * scale, 18 * scale, 1 * scale);
      ctx.fillRect(cx - 9 * scale, cy - 3 * scale, 18 * scale, 1 * scale);
      // плетёная лента
      ctx.fillStyle = "#4a2a0a";
      ctx.fillRect(cx - 5 * scale, cy - 4 * scale, 10 * scale, 2 * scale);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(cx - 4 * scale, cy - 4 * scale, 8 * scale, 1 * scale);
      // пряжка
      ctx.fillStyle = "#ffed8a";
      ctx.fillRect(cx - 1 * scale, cy - 4 * scale, 2 * scale, 2 * scale);
      ctx.fillStyle = "#1a1c2c";
      ctx.fillRect(cx, cy - 3 * scale, 1 * scale, 1 * scale);
      // шов на полях
      ctx.fillStyle = "#c98a3a";
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(cx - 8 * scale, cy - 3 * scale, 16 * scale, 1 * scale);
      break;
    }
    case "crown": {
      // Корона — как на фото: золото + красный бархат, жемчуг по аркам, крест наверху
      const y0 = cy - 3 * scale;
      // бархат красный внутри
      ctx.fillStyle = "#8b0a1a";
      ctx.fillRect(cx - 5 * scale, cy - 8 * scale, 10 * scale, 5 * scale);
      // золотой обод низ
      ctx.fillStyle = "#d4a017";
      ctx.fillRect(cx - 7 * scale, y0, 14 * scale, 3 * scale);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(cx - 7 * scale, y0, 14 * scale, 1 * scale);
      // камни на ободе: красный-бриллиант-белый черед
      ctx.fillStyle = "#7a1a1a";
      ctx.fillRect(cx - 6 * scale, y0 + 1 * scale, 2 * scale, 1 * scale);
      ctx.fillStyle = "#ff3b3b";
      ctx.fillRect(cx - 6 * scale, y0 + 1 * scale, 2 * scale, 1 * scale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 3 * scale, y0 + 1 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx - 2 * scale, y0, 1 * scale, 2 * scale);
      ctx.fillStyle = "#ff3b3b";
      ctx.fillRect(cx - 1 * scale, y0 + 1 * scale, 2 * scale, 1 * scale);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx + 2 * scale, y0 + 1 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 3 * scale, y0, 1 * scale, 2 * scale);
      ctx.fillStyle = "#ff3b3b";
      ctx.fillRect(cx + 5 * scale, y0 + 1 * scale, 2 * scale, 1 * scale);
      // золотые арки (2 боковые + центральная)
      ctx.fillStyle = "#d4a017";
      // левая арка
      ctx.fillRect(cx - 7 * scale, cy - 8 * scale, 1 * scale, 2 * scale);
      ctx.fillRect(cx - 6 * scale, cy - 9 * scale, 2 * scale, 1 * scale);
      ctx.fillRect(cx - 4 * scale, cy - 10 * scale, 2 * scale, 1 * scale);
      ctx.fillRect(cx - 2 * scale, cy - 11 * scale, 2 * scale, 1 * scale);
      // правая арка зеркально
      ctx.fillRect(cx + 6 * scale, cy - 8 * scale, 1 * scale, 2 * scale);
      ctx.fillRect(cx + 4 * scale, cy - 9 * scale, 2 * scale, 1 * scale);
      ctx.fillRect(cx + 2 * scale, cy - 10 * scale, 2 * scale, 1 * scale);
      ctx.fillRect(cx, cy - 11 * scale, 2 * scale, 1 * scale);
      // центральная стойка
      ctx.fillRect(cx - 1 * scale, cy - 11 * scale, 2 * scale, 8 * scale);
      // жемчуг по аркам (белые точки 1px)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - 7 * scale, cy - 8 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx - 6 * scale, cy - 9 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx - 4 * scale, cy - 10 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx - 2 * scale, cy - 11 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 6 * scale, cy - 8 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 5 * scale, cy - 9 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 3 * scale, cy - 10 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 1 * scale, cy - 11 * scale, 1 * scale, 1 * scale);
      // внешние жемчужины по краю обода
      ctx.fillRect(cx - 7 * scale, cy - 8 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 6 * scale, cy - 8 * scale, 1 * scale, 1 * scale);
      // крест наверху
      ctx.fillStyle = "#d4a017";
      ctx.fillRect(cx, cy - 14 * scale, 1 * scale, 4 * scale);
      ctx.fillRect(cx - 1 * scale, cy - 13 * scale, 3 * scale, 1 * scale);
      ctx.fillStyle = "#ffe066";
      ctx.fillRect(cx, cy - 14 * scale, 1 * scale, 1 * scale);
      break;
    }
    case "halo": {
      // Нимб — пиксельный, без blur/ellipse, чистые пиксели
      const pulse = Math.floor(time * 6) % 2 === 0; // пиксельный мерцание 3гц
      const col = pulse ? "#ffd23f" : "#ffef9c";
      const y = cy - 8 * scale;
      // пиксельное кольцо 15×5
      ctx.fillStyle = col;
      // верх/низ
      ctx.fillRect(cx - 5 * scale, y - 2 * scale, 10 * scale, 1 * scale);
      ctx.fillRect(cx - 5 * scale, y + 2 * scale, 10 * scale, 1 * scale);
      // бока + уголки
      ctx.fillRect(cx - 7 * scale, y - 1 * scale, 2 * scale, 3 * scale);
      ctx.fillRect(cx + 5 * scale, y - 1 * scale, 2 * scale, 3 * scale);
      ctx.fillRect(cx - 6 * scale, y - 2 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 5 * scale, y - 2 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx - 6 * scale, y + 2 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 5 * scale, y + 2 * scale, 1 * scale, 1 * scale);
      // внутренняя тень 1px
      ctx.fillStyle = "#a67c08";
      ctx.fillRect(cx - 5 * scale, y - 1 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 4 * scale, y - 1 * scale, 1 * scale, 1 * scale);
      // пиксельные искры без alpha
      if (pulse) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx - 7 * scale, y, 1 * scale, 1 * scale);
        ctx.fillRect(cx + 6 * scale, y, 1 * scale, 1 * scale);
      }
      break;
    }
    case "cosmic_crown":
    case "cosmic": {
      // Космическая корона — неоновая пульсирующая с кристаллами + звёздный шлейф (glow здесь, trail в Effects)
      const pulse = 0.75 + 0.25 * Math.sin(time * 4);
      const hueShift = (Math.sin(time * 0.7) * 15) | 0;
      // база — тёмно-фиолетовый металл
      ctx.fillStyle = `hsl(${280 + hueShift}, 85%, 60%)`;
      ctx.fillRect(cx - 7 * scale, cy - 9 * scale, 14 * scale, 8 * scale);
      // зубцы-кристаллы
      ctx.fillStyle = "#7ae0ff";
      // центральный кристалл
      ctx.fillRect(cx - 2 * scale, cy - 12 * scale, 4 * scale, 5 * scale);
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(cx - 1 * scale, cy - 11 * scale, 2 * scale, 2 * scale);
      // боковые кристаллы
      ctx.fillStyle = "#b49cff";
      ctx.fillRect(cx - 7 * scale, cy - 10 * scale, 3 * scale, 4 * scale);
      ctx.fillRect(cx + 4 * scale, cy - 10 * scale, 3 * scale, 4 * scale);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(cx - 7 * scale, cy - 10 * scale, 1 * scale, 1 * scale);
      ctx.fillRect(cx + 6 * scale, cy - 10 * scale, 1 * scale, 1 * scale);
      // красные гемы
      ctx.fillStyle = "#ff3b9a";
      ctx.fillRect(cx - 5 * scale, cy - 5 * scale, 2 * scale, 2 * scale);
      ctx.fillRect(cx + 3 * scale, cy - 5 * scale, 2 * scale, 2 * scale);
      // неоновое свечение
      ctx.shadowColor = `hsla(${285 + hueShift}, 90%, 65%, ${0.9 * pulse})`;
      ctx.shadowBlur = 14 * scale * pulse;
      ctx.strokeStyle = `hsla(${290}, 100%, 70%, ${0.85 * pulse})`;
      ctx.lineWidth = 1.5 * scale;
      ctx.strokeRect(cx - 7 * scale, cy - 9 * scale, 14 * scale, 8 * scale);
      ctx.shadowBlur = 0;
      // эмиссия — внутреннее свечение кристаллов
      ctx.fillStyle = `rgba(122,224,255,${0.25 * pulse})`;
      ctx.fillRect(cx - 8 * scale, cy - 12 * scale, 16 * scale, 14 * scale);
      // мерцающие звёзды на короне
      ctx.fillStyle = `rgba(255,255,255,${0.9 * pulse})`;
      const t2 = time * 5;
      for (let i = 0; i < 2; i++) {
        const ax = (Math.sin(t2 + i * 2.1) * 4) | 0;
        ctx.fillRect(cx + ax * scale, cy - 13 * scale, 1 * scale, 1 * scale);
      }
      break;
    }
    // Legacy aliases for migration saves (чтоб старые сейвы не падали)
    case "beret": {
      ctx.fillStyle = "#5a8a4a";
      ctx.fillRect(cx - 7 * scale, cy - 5 * scale, 13 * scale, 5 * scale);
      ctx.fillRect(cx + 5 * scale, cy - 3 * scale, 3 * scale, 2 * scale);
      ctx.fillStyle = "#3a6a2e";
      ctx.fillRect(cx - 7 * scale, cy - 1 * scale, 13 * scale, 1 * scale);
      break;
    }
    case "viking": {
      ctx.fillStyle = "#7a8290";
      ctx.fillRect(cx - 6 * scale, cy - 7 * scale, 12 * scale, 7 * scale);
      ctx.fillStyle = "#d9c48a";
      ctx.fillRect(cx - 9 * scale, cy - 9 * scale, 3 * scale, 6 * scale);
      ctx.fillRect(cx + 6 * scale, cy - 9 * scale, 3 * scale, 6 * scale);
      ctx.fillStyle = "#1a1c2c";
      ctx.fillRect(cx - 2 * scale, cy - 4 * scale, 4 * scale, 2 * scale);
      break;
    }
    case "propeller": {
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(cx - 6 * scale, cy - 6 * scale, 12 * scale, 6 * scale);
      ctx.fillStyle = "#b00";
      ctx.fillRect(cx - 1 * scale, cy - 10 * scale, 2 * scale, 4 * scale);
      ctx.fillRect(cx - 4 * scale, cy - 9 * scale, 8 * scale, 2 * scale);
      break;
    }
    case "dragon": {
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(cx - 6 * scale, cy - 7 * scale, 12 * scale, 7 * scale);
      ctx.fillStyle = "#ff6b35";
      ctx.fillRect(cx - 4 * scale, cy - 9 * scale, 3 * scale, 3 * scale);
      ctx.fillRect(cx + 1 * scale, cy - 9 * scale, 3 * scale, 3 * scale);
      ctx.fillStyle = "#f1c40f";
      ctx.fillRect(cx - 3 * scale, cy - 3 * scale, 2 * scale, 2 * scale);
      ctx.fillRect(cx + 1 * scale, cy - 3 * scale, 2 * scale, 2 * scale);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export function hatIconSVG(hatId: string): string {
  const map: Record<string, string> = {
    miner_hat: "⛏️",
    baseball_cap: "🧢",
    military_helmet: "🪖",
    beanie: "🧶",
    diamond_helmet: "💎",
    headphones: "🎧",
    glasses: "😎",
    hair: "💇",
    magician_hat: "🎩",
    cowboy: "🤠",
    halo: "😇",
    crown: "👑",
    cosmic_crown: "👑✨",
    // legacy
    beret: "🎩",
    cap_blue: "🧢",
    viking: "🪖",
    propeller: "⛑️",
    dragon: "🐉",
  };
  return map[hatId] ?? "🎩";
}

export function isHaloGlow(hatId: string): boolean {
  return hatId === "halo" || hatId === "cosmic_crown";
}
