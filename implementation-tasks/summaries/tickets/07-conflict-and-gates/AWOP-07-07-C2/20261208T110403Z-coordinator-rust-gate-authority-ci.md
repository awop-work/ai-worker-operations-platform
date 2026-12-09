# AWOP-07-07-C2 Human Gate判断時の権限確認

- Worker: `coordinator`
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v13`
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-08T11:04:03Z

## 実行結果

承認画面を開いた後、閲覧権限を失った承認者の判断を拒否した。所属の退出処理と重なった判断は、実DBで所属行の確定を待ち、競合として拒否した。退出確定後に同じ判断を送っても拒否され、Gate、判断履歴、監査は変わらなかった。所属が有効な承認者による判断では、判断と監査が各1件保存され、監査に操作者と変更前後のバージョンが記録された。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `gate_decision_rechecks_project_authority_and_records_one_authorized_audit` は専用PostgreSQLで1件成功、失敗・スキップ0件。試験入力を公開一覧のURLと必須の承認コメントに合わせて再実行した。
- Rustフォーマット、対象Clippy、CIのYAML・シェル構文、基準ツリーへのパッチ適用検査が成功。

## Findings

- 旧 `awop-07-07-c2-gate-auth-race.test.ts` の同時判断と履歴件数は、PR #183のRust CIで実行された既存のBrowser試験と対応する。今回の試験は処理中に所属を失う条件と監査の内容を補った。 [先行CI](https://github.com/awop-work/awop-control-plane/actions/runs/48018536231)

## Follow-up

- 統合候補の必須CIで新規試験の実行を確認する。旧CIは現行版に残っている。
