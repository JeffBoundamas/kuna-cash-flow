// Rapport PDF de Kuna Finance (A4), sans dépendance à l'écran : le même fichier sert dans l'application et chez
// l'assistant WhatsApp (copie dans le projet Jarvis : src/lib/jarvis/kuna-rapport/). Modifier les deux ensemble.
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { forecast, isLate } from "./report-data";
import type { ReportData, ReportDebt, ReportLine, ReportTheme } from "./report-data";

export interface ReportAssets {
  regular: Uint8Array;
  semibold: Uint8Array;
  condensed: Uint8Array;
  logo: Uint8Array;
}

const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const WHITE = rgb(1, 1, 1);
const RED = hex("#B83223");

interface Look {
  main: RGB;
  accent: RGB;
  /** Période écrite sur le bandeau. */
  onMain: RGB;
  income: RGB;
  ink: RGB;
  grey: RGB;
  line: RGB;
  soft: RGB;
  palette: string[];
}
const LOOKS: Record<ReportTheme, Look> = {
  donut: {
    main: hex("#0B6B43"), accent: hex("#FFC21A"), onMain: hex("#FFC21A"), income: hex("#0B6B43"),
    ink: hex("#11271C"), grey: hex("#55665C"), line: hex("#DBE2DD"), soft: hex("#F2F6F3"),
    palette: ["#0B6B43", "#D73B30", "#2D4BB8", "#FFC21A", "#C23B78", "#8E44AD", "#EA5F28", "#8FA396"],
  },
  bleu: {
    main: hex("#1B2A6B"), accent: hex("#E8392A"), onMain: WHITE, income: hex("#127A5B"),
    ink: hex("#141A35"), grey: hex("#555D85"), line: hex("#D9DBE5"), soft: hex("#F0F3FB"),
    palette: ["#1B2A6B", "#E8392A", "#4D74E1", "#F5A524", "#20A282", "#7B4EB6", "#D25380", "#A7B0CE"],
  },
};

const W = 595.28;
const H = 841.89;
const M = 42;
const BOTTOM = 62;

const money = (n: number, sign = false): string => {
  const r = Math.round(n);
  const digits = String(Math.abs(r)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
  return `${r < 0 ? "\u2212" : sign && r > 0 ? "+" : ""}${digits}`;
};
const shortDate = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const longDate = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

/** Au-delà de sept, les plus petites rubriques sont regroupées : aucune part ne disparaît. */
const grouped = (lines: ReportLine[], palette: string[]): (ReportLine & { color: string })[] => {
  const neutral = palette[palette.length - 1]!;
  const sorted = lines.filter((l) => l.amount > 0).sort((a, b) => b.amount - a.amount);
  const kept = sorted.length > 8 ? sorted.slice(0, 7) : sorted;
  const rest = sorted.slice(kept.length).reduce((s, l) => s + l.amount, 0);
  const used = new Set(kept.map((l) => l.color).filter(Boolean));
  const taken = new Set<string>();
  const colored = kept.map((l) => {
    const free = palette.find((c) => !taken.has(c) && !used.has(c)) ?? neutral;
    const color = l.color && !taken.has(l.color) ? l.color : free;
    taken.add(color);
    return { ...l, color };
  });
  return rest > 0 ? [...colored, { name: "Autres", amount: rest, color: neutral }] : colored;
};

export async function buildReportPdf(data: ReportData, assets: ReportAssets): Promise<Uint8Array> {
  const look = LOOKS[data.theme];
  const { main: MAIN, ink: INK, grey: GREY, line: LINE, soft: SOFT, income: INCOME } = look;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const regular = await doc.embedFont(assets.regular, { subset: true });
  const semi = await doc.embedFont(assets.semibold, { subset: true });
  const cond = await doc.embedFont(assets.condensed, { subset: true });
  const logo = await doc.embedPng(assets.logo);
  doc.setTitle(`Kuna Finance, rapport ${data.period}`);
  doc.setAuthor("Kuna Finance by JOBS Conseil");
  doc.setCreator("Kuna Finance");

  const known = new Set(regular.getCharacterSet());
  /** Retire ce que la police ne sait pas dessiner (emojis…). */
  const clean = (s: string): string =>
    [...s.replace(/[\u202F\u2009]/g, "\u00A0").replace(/[\r\n\t]/g, " ")].filter((c) => known.has(c.codePointAt(0)!)).join("").replace(/ {2,}/g, " ").trim();

  let page: PDFPage = doc.addPage([W, H]);
  let y = 0; // distance depuis le haut

  const text = (s: string, x: number, top: number, size: number, font: PDFFont, color: RGB = look.ink, align: "left" | "right" | "center" = "left") => {
    const t = clean(s);
    const w = font.widthOfTextAtSize(t, size);
    page.drawText(t, { x: align === "right" ? x - w : align === "center" ? x - w / 2 : x, y: H - top, size, font, color });
    return w;
  };
  const fit = (s: string, max: number, size: number, font: PDFFont): string => {
    let t = clean(s);
    if (font.widthOfTextAtSize(t, size) <= max) return t;
    while (t && font.widthOfTextAtSize(`${t}…`, size) > max) t = t.slice(0, -1).trimEnd();
    return `${t}…`;
  };
  const rect = (x: number, top: number, w: number, h: number, color: RGB) => page.drawRectangle({ x, y: H - top - h, width: w, height: h, color });
  const line = (top: number, color: RGB = look.line, thickness = 0.7) =>
    page.drawLine({ start: { x: M, y: H - top }, end: { x: W - M, y: H - top }, thickness, color });

  /** Bandeau de l'habillage : dents or sur vert, ou frise de cercles et chevrons sur bleu avec un filet corail. */
  const banner = (h: number) => {
    rect(0, 0, W, h, look.main);
    if (data.theme === "bleu") {
      const cell = 34;
      const pen = { borderColor: WHITE, borderWidth: 1.7, borderOpacity: 0.12 };
      for (let row = 0; (row + 1) * cell <= h + 2; row++) {
        for (let col = 0; col < 3; col++) {
          const x = W - (3 - col) * cell;
          const top = row * cell;
          if ((row + col) % 2) {
            for (const radius of [13, 8, 3]) page.drawCircle({ x: x + cell / 2, y: H - top - cell / 2, size: radius, ...pen });
          } else {
            for (const d of [4, 12, 20]) page.drawSvgPath(`M${x + 4} ${top + d}L${x + cell / 2} ${top + d + 10}L${x + cell - 4} ${top + d}`, { x: 0, y: H, ...pen });
          }
        }
      }
      rect(0, h, W, 5, look.accent);
      return;
    }
    rect(0, h, W, 9, look.accent);
    let path = "";
    for (let x = 0; x < W; x += 14) path += `M${x} 0L${x + 7} 9L${x + 14} 0Z`;
    page.drawSvgPath(path, { x: 0, y: H - h, color: look.main });
  };

  // En-tête de la première page
  banner(104);
  rect(M, 26, 52, 52, WHITE);
  const k = Math.min(42 / logo.width, 42 / logo.height);
  page.drawImage(logo, { x: M + 26 - (logo.width * k) / 2, y: H - 52 - (logo.height * k) / 2, width: logo.width * k, height: logo.height * k });
  text("Kuna Finance", M + 64, 55, 27, cond, WHITE);
  text("by JOBS Conseil", M + 64, 72, 11, regular, WHITE);
  text("Rapport financier", W - M, 46, 11, regular, WHITE, "right");
  text(data.period, W - M, 68, 21, cond, look.onMain, "right");
  y = 140;

  const nextPage = () => {
    page = doc.addPage([W, H]);
    banner(34);
    text("Kuna Finance", M, 23, 14, cond, WHITE);
    text(`Rapport financier, ${data.period}`, W - M, 22, 10, regular, WHITE, "right");
    y = 70;
  };
  const room = (h: number) => {
    if (y + h > H - BOTTOM) nextPage();
  };
  const heading = (s: string, keep = 60) => {
    room(38 + keep);
    if (y > 80) y += 28;
    text(s, M, y, 17, cond, MAIN);
    y += 10;
  };

  if (data.owner) text(`Préparé pour ${data.owner}`, M, y, 11, semi);
  text(`Établi le ${data.generatedAt}`, W - M, y, 10, regular, GREY, "right");
  y += 16;

  // Chiffres du mois
  const net = data.income - data.spent;
  const figures: [string, number, RGB, boolean][] = [
    ["Reçu", data.income, INCOME, true],
    ["Dépensé", -data.spent, RED, true],
    ["Différence", net, net < 0 ? RED : INK, true],
    ...(data.balance === undefined ? [] : [["Solde à ce jour", data.balance, data.balance < 0 ? RED : INK, false] as [string, number, RGB, boolean]]),
  ];
  const fw = (W - 2 * M) / figures.length;
  rect(M, y, W - 2 * M, 64, SOFT);
  figures.forEach(([label, value, color, sign], i) => {
    const x = M + i * fw;
    if (i > 0) page.drawLine({ start: { x, y: H - y - 12 }, end: { x, y: H - y - 52 }, thickness: 0.7, color: LINE });
    text(label, x + 14, y + 23, 11, regular, GREY);
    let size = 23;
    while (size > 12 && cond.widthOfTextAtSize(money(value, sign), size) > fw - 24) size -= 1;
    text(money(value, sign), x + 14, y + 48, size, cond, color);
  });
  y += 74;
  text("Montants en FCFA. Les transferts entre vos propres comptes ne comptent ni en reçu ni en dépensé.", M, y + 4, 9, regular, GREY);
  y += 4;

  // Où est passé l'argent\u00A0?
  const slices = grouped(data.categories, look.palette);
  const total = slices.reduce((s, l) => s + l.amount, 0);
  if (total > 0) {
    // Pourcentages entiers dont la somme fait 100, comme dans l'application.
    const exact = slices.map((s) => (s.amount / total) * 100);
    const shares = exact.map(Math.floor);
    exact.map((e, i) => [e - Math.floor(e), i] as const).sort((a, b) => b[0] - a[0])
      .slice(0, 100 - shares.reduce((s, n) => s + n, 0)).forEach(([, i]) => { shares[i] = (shares[i] ?? 0) + 1; });
    const D = 176;
    const blockH = Math.max(D, slices.length * 22);
    heading("Où est passé l'argent\u00A0?", blockH + 6);
    y += 8;
    const cx = M + D / 2;
    const cy = y + blockH / 2;
    const R = D / 2;
    const r = R - 32;
    if (slices.length === 1) {
      page.drawCircle({ x: cx, y: H - cy, size: R, color: hex(slices[0]!.color) });
      page.drawCircle({ x: cx, y: H - cy, size: r, color: WHITE });
    } else {
      let from = -Math.PI / 2;
      for (const s of slices) {
        const angle = (s.amount / total) * 2 * Math.PI;
        const gap = Math.min(0.012, angle / 4);
        const [a, b] = [from + gap, from + angle - gap];
        const big = b - a > Math.PI ? 1 : 0;
        const pt = (q: number, rad: number) => `${(rad * Math.cos(q)).toFixed(2)} ${(rad * Math.sin(q)).toFixed(2)}`;
        page.drawSvgPath(`M${pt(a, R)}A${R} ${R} 0 ${big} 1 ${pt(b, R)}L${pt(b, r)}A${r} ${r} 0 ${big} 0 ${pt(a, r)}Z`, { x: cx, y: H - cy, color: hex(s.color) });
        from += angle;
      }
    }
    let size = 22;
    while (size > 11 && cond.widthOfTextAtSize(money(total), size) > 2 * r - 14) size -= 1;
    text(money(total), cx, cy + 4, size, cond, INK, "center");
    text("dépensés", cx, cy + 18, 10, regular, GREY, "center");

    const lx = M + D + 30;
    let ly = cy - (slices.length * 22) / 2;
    slices.forEach((s, i) => {
      if (i > 0) page.drawLine({ start: { x: lx, y: H - ly }, end: { x: W - M, y: H - ly }, thickness: 0.5, color: LINE });
      rect(lx, ly + 6.5, 9, 9, hex(s.color));
      text(fit(s.name, 150, 11, regular), lx + 17, ly + 15, 11, regular);
      text(money(s.amount), W - M - 48, ly + 15.5, 13, cond, INK, "right");
      text(`${shares[i]} %`, W - M, ly + 15, 11, regular, GREY, "right");
      ly += 22;
    });
    y += blockH + 6;
  }

  // Avec quel compte
  const paid = [...data.accounts].filter((a) => a.amount > 0).sort((a, b) => b.amount - a.amount);
  if (paid.length > 0) {
    heading("Avec quel compte", Math.min(paid.length, 3) * 22 + 6);
    y += 4;
    const max = paid[0]!.amount;
    for (const a of paid) {
      room(22);
      text(fit(a.name, 118, 11, regular), M, y + 14, 11, regular);
      const full = W - 2 * M - 130 - 84;
      rect(M + 130, y + 5, full, 11, SOFT);
      rect(M + 130, y + 5, Math.max(2, (a.amount / max) * full), 11, MAIN);
      text(money(a.amount), W - M, y + 14.5, 13, cond, INK, "right");
      y += 22;
    }
  }

  // Prévision : ce qu'il restera une fois tout encaissé et tout payé
  const plan = forecast(data);
  if (plan) {
    heading("Prévision, une fois tout réglé", 4 * 22);
    y += 2;
    const rows: [string, number, RGB, boolean][] = [
      ["Solde à ce jour", plan.balance, plan.balance < 0 ? RED : INK, false],
      ["À recevoir", plan.toReceive, INCOME, true],
      ["À payer", -plan.toPay, RED, true],
    ];
    for (const [label, value, color, sign] of rows) {
      text(label, M, y + 15, 11, regular);
      text(money(value, sign), W - M, y + 15.5, 13, cond, color, "right");
      y += 22;
      line(y);
    }
    rect(M, y, W - 2 * M, 28, SOFT);
    text("Solde prévisionnel", M + 8, y + 18.5, 11.5, semi);
    text(money(plan.result), W - M - 8, y + 19.5, 16, cond, plan.result < 0 ? RED : INCOME, "right");
    y += 30;
  }

  const debts = (title: string, list: ReportDebt[], color: RGB) => {
    if (!list.length) return;
    heading(title, 40);
    for (const d of list) {
      room(24);
      line(y);
      const late = isLate(d, data.today);
      const right = d.due ? `${late ? "en retard depuis le" : "pour le"} ${longDate(d.due)}` : "";
      text(fit(d.detail ? `${d.person}, ${d.detail}` : d.person, 250, 11, regular), M, y + 16, 11, regular);
      if (right) text(right, W - M - 84, y + 16, 10, regular, late ? RED : GREY, "right");
      text(money(d.amount), W - M, y + 16.5, 13, cond, color, "right");
      y += 24;
    }
  };
  debts("À payer", data.toPay ?? [], RED);
  debts("À recevoir", data.toReceive ?? [], INCOME);

  const moved = data.transfers ?? [];
  if (moved.length > 0) {
    heading(`Transferts entre vos comptes (${moved.length})`, 40);
    for (const t of moved) {
      room(24);
      line(y);
      text(shortDate(t.date), M, y + 16, 10, regular, GREY);
      text(fit(`${t.label}, depuis ${t.account}`, 370, 11, regular), M + 40, y + 16, 11, regular);
      text(money(t.amount), W - M, y + 16.5, 13, cond, GREY, "right");
      y += 24;
    }
  }

  // Toutes les opérations
  const X = { date: M, label: M + 40, category: M + 236, account: M + 352, amount: W - M };
  const head = () => {
    rect(M, y, W - 2 * M, 20, MAIN);
    text("Date", X.date + 6, y + 14, 10, semi, WHITE);
    text("Opération", X.label, y + 14, 10, semi, WHITE);
    text("Rubrique", X.category, y + 14, 10, semi, WHITE);
    text("Compte", X.account, y + 14, 10, semi, WHITE);
    text("Montant", X.amount - 6, y + 14, 10, semi, WHITE, "right");
    y += 20;
  };
  if (data.operations.length > 0) {
    heading(`Les opérations (${data.operations.length})`, 66);
    y += 2;
    head();
    data.operations.forEach((o, i) => {
      if (y + 20 > H - BOTTOM) {
        nextPage();
        head();
      }
      if (i % 2) rect(M, y, W - 2 * M, 20, SOFT);
      text(shortDate(o.date), X.date + 6, y + 14, 10, regular, GREY);
      text(fit(o.label || o.category, 188, 10.5, regular), X.label, y + 14, 10.5, regular);
      text(fit(o.category, 110, 10, regular), X.category, y + 14, 10, regular, GREY);
      text(fit(o.account, 84, 10, regular), X.account, y + 14, 10, regular, GREY);
      text(money(o.amount, true), X.amount - 6, y + 14.5, 12.5, cond, o.amount < 0 ? RED : INCOME, "right");
      y += 20;
    });
    line(y, MAIN, 1);
  } else {
    y += 30;
    text("Aucune opération notée sur cette période.", M, y, 12, regular, GREY);
  }

  // Pied de page : d'où vient ce document
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    page = p;
    line(H - 40);
    text("Document créé avec Kuna Finance by JOBS Conseil", M, H - 25, 9.5, semi, MAIN);
    text(`Page ${i + 1} sur ${pages.length}`, W - M, H - 25, 9.5, regular, GREY, "right");
  });
  return doc.save();
}
