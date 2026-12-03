# AWOP-09-19-C19-R10 表示名訂正

- Worker: `root`
- Attempt: 手動記録／文言修正
- Outcome: `completed`
- Execution Repository: `web`
- Updated At: 2026-10-06T18:54:00Z

## 実行結果

利用者指摘により「コードグラフを解析」を「再解析」へ変更した。モーダル、開始確認、開始ボタン、aria-labelも揃えた。確認画面で対象がリポジトリ構成とコードグラフであることを説明する。処理範囲・権限・APIの挙動は変更しない。

## 変更Path

src/app/project-maps/project-maps.tsx、tests/project-maps/interaction.integration.test.ts。

## 検証

既存interaction 33件、型検査、対象Lint、diff check成功。ローカル実行checkoutへ反映した。解析の新規実行・DB変更なし。Commit・Push・PRなし。

## Findings

内部codeGraphRefreshは既存Mapの明示的再解析を許可するフラグであり、解析対象をコードグラフのみに限定しない。利用者表示には解析全体を表す名称を使用する。

## Follow-up

なし。
