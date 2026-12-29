# Openotate

[English](README.md)

Astro dev toolbar'da bir öğeyi seç, notunu yaz; kodlama ajanın o öğenin tam kaynak satırını alsın.

Tek bir yığın için yapıldı: Astro 7, React 19, Tailwind CSS 4 ve shadcn/ui.

## Kurulum

```bash
npx astro add openotate
```

ya da elle:

```js
// astro.config.mjs
import react from "@astrojs/react"
import { defineConfig } from "astro/config"
import openotate from "openotate"

export default defineConfig({ integrations: [react(), openotate()] })
```

`astro dev` komutunu başlat ve ajanını ekrana yazılan adrese bağla:

```bash
claude mcp add --transport http openotate http://localhost:4321/__openotate/mcp
```

Adres, sitenin portunu taşır. Birden çok sitede çalışıyorsan her birine ayrı port ver (Astro ayarında `server: { port }`) ve ajanı proje başına ekle.

## Kullanım

1. Dev toolbar'da Openotate'i aç ve bir öğeye tıkla. ↑ ve ↓ dıştaki ya da içteki öğeyi seçer, Shift+tık öğe ekler.
2. Neyin değişeceğini yaz, Enter ile kaydet. shadcn bileşeninde yalnız burayı mı yoksa hepsini mi istediğini seçersin.
3. Ajanına söyle: "Openotate notlarımı izle ve sırayla yap."
4. Pin, notun durumunu gösterir: ○ açık, ◐ yapılıyor, ◆ incelemeni bekliyor. Yanıt yazarak geri gönder ya da kapat. Notu yalnız sen çözüldü yapabilirsin.

Paneldeki "Metni düzenle" ile metinleri kendin değiştirirsin: metne tıkla, yaz, Enter'a bas, kodun değişir. Ajan gerekmez. Metin birden çok yerde yazılıysa hangisi olduğunu seçersin. Hesaplanan bir fiyat gibi, kodda sayfadaki haliyle bulunmayan metin nota dönüşür.

Paneldeki 🕘 "Metni düzenle" ile yaptığın ve ajanın notlar için yaptığı bütün değişiklikleri gösterir, en yenisi üstte. "Geri al" yalnız o değişikliği geri alır, ötekilere dokunmaz. Aynı kod sonradan yine değiştiyse hiçbir şeyi değiştirmez ve bunu söyler. Saatine tıklayınca kod katlanır. Son 100 değişiklik saklanır. Editöründe yaptıkların listede olmaz; yalnız o sırada ajan bir notta çalışıyorsa onunkilerle birlikte görünür.

Paneldeki ⚙ ayarları açar:

- **AI Editor**: Siteyi bir editörün içinde açar. Solda [Bejamas UI](https://ui.bejamas.com/components) ya da [shadcn/ui](https://ui.shadcn.com/docs/components) bileşenleri durur. Birini sitede istediğin yere sürükleyince ajanın için not olur, ajan onu kurup oraya koyar. İlk açılışta hangi kütüphaneyi istediğini sorar. Notlar, sayfalar ve değişiklikler de soldadır; sitenin üstünden tıklamanın ne yapacağını ve sitenin genişliğini seçersin.
  - **Katmanlar** sayfayı bileşen ve öğelerden bir ağaç olarak gösterir.
  - Sağdaki **Özellikler**, tıkladığın ya da katmanlardan seçtiğin öğenindir: shadcn ya da Bejamas bileşeninin variant'ları, nitelikleri, renkleri, yazısı, boşlukları, köşeleri ve gölgesi. Seçenekler senin Tailwind temanın adlarıdır (`bg-primary` gibi) ve hemen koduna yazılır; `lg:` gibi bir ekran genişliğinde o genişlikte geçerli olanı değiştirir. Kodun hesapladığı bir değer ajanın için not olur. Her değişikliği 🕘 listesinden geri alabilirsin.
  - **Tema** kendi Tailwind temanın renklerini ve köşe yuvarlaklığını gösterir; `:root` ve `.dark` gibi her blok için ayrı değer vardır. Rengi seç ya da değeri yaz: site hemen gösterir, stil dosyana da oradaki biçimiyle (`oklch(…)` gibi) yazılır.
- **Değişikliği Claude yapsın**: Her yeni notta ya da yanıtta Claude Code kendiliğinden başlar, not incelemen için geri gelir. `claude` komutu kurulu olmalı, kendi hesabını kullanır. Dosya okuyup düzenleyebilir, nota linkini koyduğun sitelerin sayfalarını okuyabilir, komut çalıştıramaz. Yalnızca dev server'a senin bilgisayarından başka yerden ulaşılamıyorsa başlar. Notlarını zaten izleyen bir ajan varsa kapalı bırak, yoksa ikisi de aynı nota çalışır.
- **Kurulumları sormadan yap**: Başta kapalıdır. Not için paket ya da bileşen gerekiyorsa ajan ister, panel komutu notun altında aynen gösterir, "Kur"a basınca çalışır. Yalnız paket, shadcn ve Bejamas bileşeni istenebilir. `package.json` ve lockfile dışında, var olan dosyaların değişmez. Eklenen dosyalar 🕘 listesinde görünür ve geri alınabilir; paketin kendisi `node_modules` içinde kalır. Soru istemiyorsan bunu aç.
- **Dil**: İngilizce, Çince, Hintçe, İspanyolca, Arapça, Fransızca, Bengalce ya da Türkçe. İlk açılışta tarayıcının diline uyar.

Editör sormasın, sitede çalışan herkes aynı kütüphaneyi kullansın istersen:

```js
openotate({ components: "bejamas" }) // ya da "shadcn"
```

Paneldeki ⏸ CSS animasyonlarını ve videoları durdurur. Kopyala düğmesi, açık notları MCP kullanmayan ajanlar için metin olarak kopyalar. Kaynak satırına tıklayınca dosya o satırda açılır, yanında sitenin öbür dosyaları durur; oradan editöründe de açabilirsin. Paneli başlığından sürükleyip taşıyabilirsin.

## Ajan ne alır?

|          |                                                                                                     |
| -------- | --------------------------------------------------------------------------------------------------- |
| Kaynak   | `.astro` ya da `.tsx` dosyasında `dosya:satır:sütun`; `client:*` olmayan React için de              |
| Bileşen  | shadcn bileşeni, variant ve size değeri, tanımlandığı dosya                                         |
| Island   | island bileşeni ve `client:*` yönergesi, yoksa boş                                                  |
| Tailwind | sınıfların CSS'i, içindeki tema token'ları, sabit değerler için daha iyi adlar (`p-[16px]` → `p-4`) |
| Öğe      | metin, sınıflar, HTML, seçici, seçili metin                                                         |

Bileşen, prop'larını öğesine aktarıyorsa not kullanıldığı yeri gösterir; shadcn bileşenleri böyledir. Aktarmıyorsa bileşenin kendi dosyasındaki öğeyi gösterir.

## Bilmen gerekenler

- `astro build` çıktısında Openotate'ten iz kalmaz.
- Notlar projendeki `.openotate/` klasöründe durur, git bu klasörü görmez.
- MCP adresine yalnız bilgisayarındaki programlar ulaşır, web sayfaları ulaşamaz.
- `w-[13px]` gibi sabit değer taşıyan ilk not yaklaşık iki saniye sürer; Tailwind o sırada sınıflarını karşılaştırır.

MCP araçları ve geliştirme için: [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md).

## Lisans

[MIT](LICENSE)
