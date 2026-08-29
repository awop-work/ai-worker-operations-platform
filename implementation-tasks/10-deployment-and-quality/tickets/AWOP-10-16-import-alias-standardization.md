# AWOP-10-16: Repository import alias統一

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：2人日
- 種別：開発衛生のFollow-up
- 対応範囲：Repository管理下のTypeScript／TSX import、TypeScript build、Lint、実行手順
- 対応AC：製品ACなし。import解決の一貫性、NodeNext実行互換、再流入防止を対象とする
- 依存：なし

## 目的

同一ディレクトリを越えるTypeScript／TSX importをRepository root基準の`@/` aliasへ統一し、深い`../`相対Pathへの依存をなくす。WebのBundler解決と、NodeNextでemitしたJavaScriptをNodeが直接実行する既存経路を両立させる。

## Write Scope

- Repository管理下の`.ts`／`.tsx`にあるimport／export module specifier
- `tsconfig*.json`のalias解決設定
- `package.json`のTypeScript build／typecheck／test script
- `eslint.config.ts`のimport規約
- `scripts/quality/rewrite-import-aliases.ts`
- `tests/unit/rewrite-import-aliases.test.ts`
- `.agents/skills/awop-typescript/SKILL.md`
- 本Ticketと領域10 READMEのFollow-up一覧

製品の業務仕様、Database Schema／Migration、API契約、Runtime状態、依存Packageは変更しない。

## 対象

- [ ] 同一ディレクトリ内は`./`を許可し、親ディレクトリへ遡る`../` importを`@/`へ置換する
- [ ] Web、Runner、Repository Agent、Repository Maintenance、Spike／TestのTypeScript解決で同じ`@/`規約を使えるようにする
- [ ] NodeNextのemit後に残る`@/`を、対象buildの出力構造に対応した相対`.js` specifierへ安全に書き換える
- [ ] Lintで新しい`../` importの再流入を拒否する
- [ ] alias書き換え処理をUnit Testで検証する
- [ ] TypeScript Skillへsourceとemitの規約を記録する

## 対象外

- 同一ディレクトリの`./` importまでaliasへ変更すること
- Node実行時のcustom loader、常駐alias resolver、Module hookの追加
- alias対応だけを目的とした外部Packageの追加
- `dist`や`.next`など生成物のRepository登録
- 製品機能、Schema、Migration、外部接続の変更

## 受け入れ条件

- [ ] Repository管理下のTypeScript／TSXで親ディレクトリを遡るimportがLintにより禁止され、既存違反が残らない
- [ ] `@/` importを含むNodeNext対象をbuildした後、生成JavaScriptに未解決の`@/` specifierが残らない
- [ ] Runner、Repository Agent、Maintenance、Spike／Testの既存Node実行入口を変更せず利用できる
- [ ] Webの既存`@/`解決を維持し、同一ディレクトリの短い`./` importを不要に長くしない
- [ ] 新しいRuntime依存Packageを追加しない

## 検証

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm run test:import-alias-tool`
- [ ] `npm run test`
- [ ] `npm run build`
- [ ] `npm run check:decisions`
- [ ] `git diff --check`

## 実装メモ

TypeScriptの`paths`はemitされたJavaScriptのmodule specifierを書き換えない。source側の`@/`を正本とし、NodeNext buildだけRepository内の後処理で各`outDir`に対応する相対`.js` specifierへ変換する。外部alias packageやNode runtime hookは導入しない。
