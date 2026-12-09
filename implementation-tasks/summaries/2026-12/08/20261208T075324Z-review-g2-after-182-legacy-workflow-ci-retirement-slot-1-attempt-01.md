# review-g2-after-182-legacy-workflow-ci-retirement 実行Summary

- Task: review-g2-after-182-legacy-workflow-ci-retirement
- Worker: slot-1
- Attempt: 82f89709-78da-48a0-a52e-2d3d86be7e33
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T07:53:24.660Z

## 実行結果

旧CIの撤去可否は確定できなかった。指定されたControl Planeの隔離配布コピーの場所が提示されておらず、登録作業ツリーのHEADは指定の4bf524cではない。G1受入前の撤去は行わず、対象コピーで旧11ケースとパス限定ゲートの条件を照合する必要がある。

## 変更Path

- なし

## 検証

- git rev-parse --short HEAD; git cat-file -t 4bf524c: 登録作業ツリーのHEADは3dc0c73。指定コミットは同ツリーのGitオブジェクトとして利用できなかった。
- 指定されたspecの移行台帳とAWOP-04-13-C1の記録を読み取り: 既存の検証記録とPR #182のCI成功報告を確認した。テスト再実行、CI起動、外部接続は行っていない。

## Findings

- 報告（未検証）: 観測: specのdocs/migrations/rust/feature-inventory.md:143では、PR #182前の基準90c0bd4について、旧結果継続11ケースのうち5件はRust必須実DB試験で一部を確認し、6件は直接対応を特定できなかったと記録している。この件数をPR #182後の不足件数として扱うことはできない。
- 報告（未検証）: 観測: specのimplementation-tasks/summaries/tickets/04-workflow/AWOP-04-13-C1/20261208T054717Z-coordinator-workflow-gate-integration.mdは、11ケースを照合し、所属失効後のEvaluator再送拒否、Checkpoint照合元の失効、新規受理・再試行、Finalizer保存失敗後の回復を追加したと記録している。同記録はRust試験としてcrates/awop-control-plane/tests/browser_auth_http.rsのsession_http_matches_cookie_csrf_and_persisted_transitionを挙げている。
- 報告（未検証）: 観測: specのimplementation-tasks/summaries/tickets/04-workflow/AWOP-04-13-C1/20261208T074950Z-coordinator-staging-workflow-scope-cutover.mdは、PR #182の必須CI成功、マージ後4bf524cとCI検証ツリー772ee22の一致、Rust契約試験とCritical database gatesの成功を報告している。ただし、この記録だけでは旧11ケースの各アサーションがCI選択対象に含まれることは確定できない。
- 報告（未検証）: 観測: 登録作業ツリーの.github/workflows/task-workflow-continuity.ymlは、5つの指定パスに変更があるPRで起動し、実DB試験名の接頭辞「a real database only treats OPEN Gate」で1ケースを選択している。これは指定HEADでの条件としては未確認であり、Rust側との同等性も未判定。
- 報告（未検証）: 提案: 4bf524cの隔離配布コピーで、旧結果継続11ケースそれぞれの選択条件・アサーションとRust必須CIのテスト選択を照合する。パス限定ゲートについてもOPEN GateのProject・Taskスコープを含む選択ケース全体を比較し、固有条件が残る場合だけRust試験と必須CI選択に追加する。現時点で失われる固有条件の数や最小修正先は確定できない。

## Follow-up

- HEAD 4bf524cのControl Plane隔離配布コピーの絶対パスを提示してください。指定された読み取り範囲だけを確認し、ケース別対応と撤去後に残す条件を確定します。
