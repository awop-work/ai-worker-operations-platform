# AWOP Console v7 Design Reference

領域09の機能実装と受入完了後に行うUI Design調整の参照資料を保存する。

## 参照資料

- [`AWOP Console v7.dc.html`](./AWOP%20Console%20v7.dc.html)：視覚構成、画面状態、Prototypeの状態遷移定義
- [`support.js.txt`](./support.js.txt)：Design Component用Runtimeの保管Copy

`support.js.txt`は画面切替、Filter、Drawer、Accordion、Tab、判断処理のpending／success／errorを確認する参考資料である。製品SourceへImportせず、AWOP WebではReactのState、Next.jsのRouting、CSSと実API応答に置き換える。

Prototypeの固定幅、inline style、疑似Data、外部Font読み込みは製品へそのまま移植しない。Semantic HTML、Keyboard／Focus、小画面、`prefers-reduced-motion`、same-originの`/api/*`境界を維持する。

## 原本照合

| File | SHA-256 |
| --- | --- |
| `AWOP Console v7.dc.html` | `c1cbec6eb2074238ced83f462236d9a350e0cba4fb099b1e7b6e887e4489f51c` |
| `support.js.txt` | `8fe7df74405f3c55f49b7249c74ea1397e65d07dea2b1bd3b4a489bec2e28cbe` |

このDirectoryは参照資料だけを所有し、現行TicketのScope、受け入れ条件、状態を変更しない。
