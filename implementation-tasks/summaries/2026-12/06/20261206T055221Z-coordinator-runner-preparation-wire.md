# 通常起動のRunnerから送る準備照合

- Worker: `coordinator`
- Attempt: Workerの差分を隔離した配布元で生成・検証
- Outcome: `completed`
- Execution Repository: `protocol`
- Updated At: 2026-12-06T05:52:21Z

## 実行結果

`RECONCILE_PREPARATION` を既存のRunner Availability要求に追加した。既存の依頼会話と初期解析に必要な準備を、現在Sessionと対象Repositoryの同意を照合したうえで通知する。一般Task受領を可能にする既存の `RECONCILE` と別の要求にした。

## 変更Path

- `schemas/runner/availability.schema.json` と `spec/rules/runner-session.md`。
- 正式生成器による `bindings/typescript/src/generated/{runner,schemas,validators}.ts` と `crates/awop-protocol/src/wire/dto/runner_availability.rs`。
- `contract-revision.json` を正式な生成コマンドで更新した。

## 検証

- 配布固定先 `b597a4c` と同一ソースの `9211f9b` から、WorkerのSchema・仕様差分だけを反映して再生成した。
- RustとTypeScriptで、旧通知2種と新通知、従来応答を受理し、Session欠落・余分なフィールド・未知の操作を拒否した。Rustは同じ入力が生成DTOでも一致することを確認した。
- `npm run typecheck`、`npm run build`、契約manifestの照合、生成物の再生成一致、`git diff --check` が成功。TypeScript検証器で変わったスキーマ定義2件は、いずれもAvailabilityだった。

## Findings

- 初回Workerの報告は、登録チェックアウトに別の変更があったため生成物未反映の状態だった。隔離版に生成・動作確認済みの候補を保存した。
- Control Planeの依頼会話、自動初期解析と手動初期解析は、現在も一般Task受領に共用される `AVAILABLE` を参照する。

## Follow-up

- Control Planeの準備の照合・失効とRunnerの通常起動を実装し、既存の受付条件を含む結合試験のあとで配布する。
