# review-g2-after-182-legacy-workflow-ci-retirement 実行Summary

- Task: review-g2-after-182-legacy-workflow-ci-retirement
- Worker: slot-1
- Attempt: 3fb3c833-3b95-40e0-8e6f-9acb2461a0d3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T07:58:02.948Z

## 実行結果

固定コピーのHEADは指定どおり4bf524c5ffe7cbabf1740651a5e7f7500be38760。旧結果継続11ケースのうち10ケースは対応するRust必須DB試験の条件を特定した。残るExplore後の分岐1ケースは4分岐中2分岐の実DB検証を特定できず、旧結果継続ステップの撤去判断は保留する。パス限定のHuman Gate専用CIは主要条件がRustで検証されるが、別ProjectのGateを独立に除外する条件は未確認。いずれもG1受入前には撤去しない。

## 変更Path

- なし

## 検証

- git -C [local path omitted] rev-parse HEAD: 指定HEAD 4bf524c5ffe7cbabf1740651a5e7f7500be38760と一致。登録作業ツリーのHEADは使用していない。
- 読み取り専用のCI定義・テスト・指定記録の照合: 試験、CI、DB接続、外部接続は実行していない。PR #182の必須CI成功は指定の20261208T074950Z-coordinator-staging-workflow-scope-cutover.mdの記録に基づく。

## Findings

- 報告（未検証）: 共通の実行根拠: .github/workflows/ci.ymlのRust Control Plane contractsジョブはRun Rust database contract testsでbrowser_auth_httpのignored試験を実DBで実行し、Scope停止だけを独立DBでexact実行する。旧結果継続はCritical database gates内でPRごとに11ケースのファイルを別途実行する。PR #182の記録はRust契約試験とCritical database gatesの成功、およびCI検証ツリーと4bf524cの一致を報告している。
- 報告（未検証）: 旧11ケースの対応1–5: tests/integration/awop-04-13-result-continuation.test.ts:231のImplementation受理・独立Validation・重複防止はcrates/awop-control-plane/tests/browser_auth_http.rs:7231以降の並行受理、結果1件、VALIDATE命令1件、VERIFYING、再送の検査に対応。:287の保存済みExecution不一致は同ファイル:7800付近の不一致によるCONFLICTとDB状態不変に対応。:327のEvaluator PASSからVerified Impact・Snapshot・Finalizer順序は同:7981以降のMap不整合拒否、Snapshot、Finalizer保存失敗と回復・再送に対応。:426のEvaluator失敗から判断待ちは同:8430以降の失敗結果1件、再計画、OPEN Gate、WAITING、Snapshot・Finalizer不増に対応。:444の分類欠落は同:8490以降のCONFLICTと結果・証跡・命令・応答記録不変に対応。
- 報告（未検証）: 旧11ケースの対応6–11: :473のExplore後4分岐は部分対応で、NO_ACTIONはbrowser_auth_http.rs:6579以降、IMPLEMENTATIONはcrates/awop-control-plane/src/runner_task_receipt.rs:719以降で検証する。:508のCLI受領・異なるdigest・子Task挿入失敗と再送は同Rust試験:719–931に対応し、CIは明示的に成功行を確認する。:578の再計画Checkpoint失敗はbrowser_auth_http.rs:7478以降で新規受理・保存済み結果の再試行と状態不変を検証。:688の契約変更・識別子欠落・後続命令保存失敗は同:7700以降で拒否と巻き戻しを検証。:704のVerifier失敗は同:7875以降で証跡保存とSupervisor命令を検証。:722のScope停止4分岐は同:250以降のscope_stop_matrix_persists_approval_and_releases_leaseで直接・Queue経由と契約内外、巻き戻し、承認対象、Checkpoint後のLease解放を検証する。
- 報告（未検証）: 固有条件1: 旧:473はNO_ACTION、EXPLORE、HUMAN_GATE、IMPLEMENTATIONの4分岐それぞれで親Task DONE、再送、子TaskまたはGateの件数、Snapshot不増を確認する。Rustの実DB試験ではEXPLORE子Task作成とHUMAN_GATE作成の2分岐について同等の一連のアサーションを特定できなかった。runner_workflow_explore_done.rs:16の分岐実装だけでは検証の代替にならない。最小修正先は既存のRust実DB試験browser_auth_http.rsまたはrunner_task_receipt.rsに両分岐の受理・再送・永続化を追加すること。
- 報告（未検証）: パス限定CIの選択条件: .github/workflows/task-workflow-continuity.ymlはPRで旧実装3パス、旧テスト1パス、同workflow自身の計5パスのいずれかが変わる場合だけ起動し、旧テスト名の接頭辞に一致する1ケースを隔離PostgreSQLで実行する。TAPの成功と対象ケースの実行を確認する。旧テストは同Project・同TaskのOPENのみtrue、Gateなし・別Task・別Project・APPROVEDはfalseを確認する。
- 報告（未検証）: Human GateのRust対応: crates/awop-control-plane/tests/browser_auth_http.rs:1368以降は同Project・同TaskのOPENで統合確認をCONFLICTにしDB状態を維持、APPROVED後は同Projectの別TaskにOPENがあってもDONEに進むことを実DBで確認する。実装のbrowser_integration_confirm.rs:243はproject_id、task_id、OPENを全て絞る。ただし別ProjectのOPENを独立に置いたアサーションは特定できず、旧専用CIの1ケース中1条件が未対応として残る。最小修正先は既存のcheck_integration_confirmationに別ProjectのGateを追加し、対象Taskの確認を妨げないことを検証する箇所。
- 報告（未検証）: 撤去範囲の注意: .github/actions/run-workflow-database-gates/action.ymlはworkflow_dispatch専用の別ゲート群であり、今回のパス限定workflowや必須の結果継続11ケースとは別物。Critical database gatesの他の21ファイルや手動Workflowゲート全体の撤去は、この照合から判断できない。

## Follow-up

- G1受入後、Exploreの残る2分岐と別ProjectのGate条件について既存Rust実DB試験に必要なアサーションを追加し、必須CIで成功を確認したうえで、旧結果継続ステップとパス限定専用workflowの撤去を判断する。
