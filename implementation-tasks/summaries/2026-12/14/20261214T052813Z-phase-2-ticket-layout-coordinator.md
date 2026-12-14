# 第2フェーズのチケット管理資料の整理

- Worker: Coordinator
- Attempt: 手動記録（phase-2-ticket-layout）
- Outcome: completed
- Execution Repository: spec
- Updated At: 2026-12-14T05:28:13Z

## 実行結果

第2フェーズの一覧、着手順、要件・受け入れ条件との対応表を `implementation-tasks/` 直下に移した。第1フェーズの管理資料3点は `phase-1/` にまとめた。正式チケットの状態、依存、見積もり、受け入れ条件は変えていない。製品の実装は対象外。

## 変更Path

- `implementation-tasks/` の README、PHASE_2、EXECUTION_ORDER、TRACEABILITY、テンプレート、`phase-1/`、`17-phase-2/README.md`
- 04・10・11・12章の参照箇所、第2フェーズのチケット、12月14日の旧一覧を参照したSummary 2件はリンク先のみ更新。

## 検証

- 変更前の spec `6415148f06a9` と比較。旧資料の参照先、変更した文書の相対リンクと見出し、IDの一意性、親子関係、工数、依存と着手順、要件51節とAC-01〜38の対応を確認。第1フェーズは完了1,096件・取り消し10件。第2フェーズは161件すべてBACKLOG、実行単位137件、490人日。先行なしは12件。
- `git diff --check` と新規ファイルの `git diff --no-index --check` は成功。
- awop-ops `ff68ccc3b641` の `npm run check:traceability` と `npm run check:decision-mapping` は既存のテストケース数、工数、A-25等で失敗。出力は変更前と一致。`npm run check:open-decisions` はB-09を扱えない既存のエラーが残り、B-07の期限に関する2件は解消。追加の指摘はない。

## Findings

文書検査と実行記録の保存処理が直下の章を参照するため、01〜13章と17章のディレクトリを維持した。旧一覧を章のREADMEとして工数集計に含めないよう、元のファイル名 `PHASE_1.md` を保った。B-07は決定管理簿に合わせ、承認期限の対象と影響を受けるチケットを区別した。

## Follow-up

既存の文書検査の指摘は今回の整理の対象外。製品の実装やチケットの着手可否の判定は行っていない。
