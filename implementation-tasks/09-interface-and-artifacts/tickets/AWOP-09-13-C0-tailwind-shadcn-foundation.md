# AWOP-09-13-C0: Tailwind CSS／shadcn/uiのWeb視覚基盤

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14
- 親チケット：AWOP-09-13
- 依存：AWOP-09-12-R2を含む受入済みWeb成果
- 所有Repository：`awop-web`

## Write Scope

- `package.json`
- `package-lock.json`
- `postcss.config.mjs`
- `components.json`
- `src/app/globals.css`
- `src/components/ui/**`（導入する最小部品のみ）
- `src/lib/utils.ts`（部品が必要とする場合のみ）
- `tests/ui-foundation/**`（必要な回帰Testのみ）

## 目的

既存Next.js 16／React 19画面を崩さず、後続画面で再利用できるTailwind CSS／shadcn/ui基盤を成立させる。

## 対象

- [ ] 公式の現行Next.js向け手順に従いTailwind CSS、PostCSS設定、必要最小限のshadcn/ui部品を導入する
- [ ] Console v7由来の既存色・余白・Focus変数をTailwind／部品と整合させ、後続画面が使用できるButton、Badge、Surface等の最小部品を選定する
- [ ] `@/*` alias、CSS Modules、既存Global Styleとの競合を解消し、導入PackageとLockfileを整合させる

## 対象外

- Dashboard／Navigationなど個別画面の視覚改修（C1以降）
- 外部Font／CDN、擬似Data、API・認可・状態遷移の変更
- CLI既定値を無確認で既存Global CSSへ上書き適用すること

## 受け入れ条件

- [ ] Tailwind Utilityとshadcn/uiの最小部品をWeb SourceからImportでき、Next BuildとTypecheckが成功する
- [ ] 既存の全画面が基盤導入だけで壊れず、Global Style・Focus・小画面の基本表示が維持される
- [ ] 追加依存は使う部品に必要な範囲に限られ、生成差分・Lockfileに不要な変更がない

## 検証

- [ ] `npm run typecheck`、対象Lint、`npm run build`
- [ ] 既存画面の代表render Testと必要なUI基盤Test
- [ ] `git diff --check`、依存・Global CSS差分確認

## 実装メモ

- 利用者はnpm公開Registryの必要Package取得を許可済み。既存`@awop/protocol`固定Git依存の解決時だけGitHub接続可。認証情報・製品Dataは送信しない。
- 既存の`@/*` aliasを再利用する。公式資料：[Tailwind Next.js](https://tailwindcss.com/docs/installation/framework-guides/nextjs)、[shadcn/ui Next.js](https://ui.shadcn.com/docs/installation/next)。
- WorkerはWeb所有Repositoryの`AGENTS.md`とUI／Next.js／React／TypeScript／Testの該当Skillを読む。09-12成果、既存Scope外差分を保護する。
