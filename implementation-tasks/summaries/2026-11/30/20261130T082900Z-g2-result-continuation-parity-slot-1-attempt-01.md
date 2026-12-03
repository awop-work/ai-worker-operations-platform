# g2-result-continuation-parity 実行Summary

- Task: g2-result-continuation-parity
- Worker: slot-1
- Attempt: eb7af8d7-9167-4c42-86e3-69f8a3a891ff
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T08:29:00.486Z

## 実行結果

指定コミットのTS実DBゲート11ケースをRustの実DB試験と照合した。Explore継続と汎用的なリプレイ・拒否には部分的な直接カバレッジがあるが、11ケース全体と同等の直接カバレッジは確認できなかった。未確認は試験上の差分であり、実装不具合を意味しない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short -- 対象パス: HEADは指定された3dc0c73554354d78095da29ef63d72f339b6bad8。対象srcに未コミット変更があるため、比較にはgit show HEADとgit grep HEADを使用した。
- 指定TS試験とcrates/awop-control-plane/testsのコミット済み内容を読み取り照合: 実DB試験は実行していない。Rust側の関連ヘルパーは、隔離PostgreSQL fixtureを必要とするignore付き試験から呼ばれる。

## Findings

- 報告（未検証）: 共通のRust側試験: crates/awop-control-plane/tests/browser_auth_http.rs:55のsession_http_matches_cookie_csrf_and_persisted_transitionが、同:203でcheck_command_poll_continues_saved_result（同:4614）を呼ぶ。これは単独の#[test]ではなく実DB試験内のヘルパーである。保存済みExplore ResultとEvidenceをSQLで投入し（同:4710）、認証付き並行pollでSUPERVISIONが1件だけclaimされ、継続Evidenceが1件となることを確認する（同:4751-4777）。以下の「関連試験」はこの名前と場所を指す。
- 報告（未検証）: 1. TS tests/integration/awop-04-13-result-continuation.test.ts:231: Implementation結果の重複排除、独立Validationの発行、content identityの伝播と非DONEを確認。判定: 部分的。関連試験はExplore Resultの再送成功と変更再送のCONFLICT、継続Evidenceの1件維持を確認する（browser_auth_http.rs:4827-4839）。ImplementationからVALIDATIONへの発行、独立性、content identity、状態とSnapshotは未確認。
- 報告（未検証）: 2. TS同:287: 保存済みImplementationのexecution identity不一致時、Validation Result、Evidence、outbox、task、executionがロールバックし診断を返す。判定: 直接カバレッジなし。最も近い関連試験は不正Explore結果のCONFLICTとResult件数0を確認する（browser_auth_http.rs:4795-4813）。保存済みImplementation identityの改変、Validation経路、全状態の不変性と指定診断は未確認。
- 報告（未検証）: 3. TS同:327: Evaluator PASS後、Verified ImpactまでSnapshotとFinalizerを保留し、Snapshot commit後の配信失敗・再試行・重複排除を確認する。判定: 直接カバレッジなし。関連試験は保存済みExploreからの再開と重複排除を確認する（browser_auth_http.rs:4757-4777, 4827-4839）。Impact検証、Snapshotのcommit順序、Finalizer配信・再試行、権限失効時再送は未確認。
- 報告（未検証）: 4. TS同:426: Evaluator失敗を保持し、Supervisorのreplan提案でOPEN gateとWAITINGを作り、Finalizerを起動しない。判定: 直接カバレッジなし。関連試験にはSupervisor結果と既存gateに関する確認があるが（browser_auth_http.rs:4888-4928）、Evaluator失敗からのreplan、gate作成、WAITING、Finalizer抑止は検証していない。
- 報告（未検証）: 5. TS同:444: failureClassificationのないEvaluator失敗を指定診断で拒否し、Result、Evidence、outboxとacknowledgementを維持する。判定: 直接カバレッジなし。関連試験は不正workflowの拒否とResult未保存を確認する（browser_auth_http.rs:4795-4813）が、Evaluator分類欠落、診断、Evidenceとoutboxのロールバックは未確認。
- 報告（未検証）: 6. TS同:473: Explore完了後もSupervisor受理までIN_PROGRESSとし、NO_ACTION、EXPLORE、HUMAN_GATE、IMPLEMENTATIONの各選択に応じたDONE、子Taskまたはgate、再送を確認する。判定: 部分的。関連試験は保存済みExploreからSUPERVISIONを発行し、NO_ACTION受理・再送後にDONEとResult1件を確認する（browser_auth_http.rs:4764-4777, 4888-4928）。元のExplore ingress、受理前の状態アサーション、他の3選択と子Task・gate作成は未確認。
- 報告（未検証）: 7. TS同:508: immutable CLI receiptから認証済みExploreとSupervisor受理へ進み、複数digestの区別、子Task作成失敗時の遅いロールバック、履歴とreceipt不変性を確認する。判定: 部分的。関連試験はCLI receiptを設定した保存済みExploreから認証付きpollでSupervisorを発行し、不正Supervisor結果のResult未保存とNO_ACTION受理を確認する（browser_auth_http.rs:4699-4733, 4751-4777, 4841-4928）。receiptの実際の発行からの経路、digest間の関係、子Task作成途中の失敗と履歴・receipt不変性は未確認。
- 報告（未検証）: 8. TS同:578: replanのcheckpoint取得失敗をingressと保存済み継続の両経路に注入し、Result、gate、WAITING等をロールバックし、診断から内部詳細を除く。判定: 直接カバレッジなし。関連試験は不正Supervisor結果のCONFLICTとResult未保存を確認する（browser_auth_http.rs:4841-4886）が、checkpoint障害注入、保存済みreplan再開、広範なDB状態の不変性と診断の秘匿は未確認。
- 報告（未検証）: 9. TS同:688: 変更されたContractと欠落content identityを拒否し、後続enqueue失敗でResultとVALIDATEをロールバックする。判定: 直接カバレッジなし。関連試験は不正なImplementation workflowのCONFLICTを確認する（browser_auth_http.rs:4815-4826）が、Contract変更、content identity欠落、下流enqueue後のトランザクション失敗は未確認。
- 報告（未検証）: 10. TS同:704: 独立Verifierの失敗後にSUPERVISIONとVALIDATION_REPLANを発行し、Snapshotなし・IN_PROGRESSを確認する。判定: 直接カバレッジなし。関連試験はExplore結果からSUPERVISIONを発行する（browser_auth_http.rs:4764-4770）が、失敗したValidation、該当purpose、Evidence保持と状態は未確認。TSのケース名には再起動とあるが、本文は新規プロセスの起動自体を明示的にアサートしていない。
- 報告（未検証）: 11. TS同:722: Scope stopで承認対象とWAITINGを原子的に記録し、CHECKPOINTの配信・検証、再送や失敗時の状態を確認する。判定: 直接カバレッジなし。関連試験の既存gateによるSupervisor受理拒否（browser_auth_http.rs:4894-4908）は近接するgate確認にとどまる。Scope stopからのgate分類・承認対象、要求write範囲、checkpoint、lease・reservation、queued経路とロールバックは未確認。

## Follow-up

- なし
