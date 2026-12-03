# migration-source-verdict-047 実行Summary

- Task: migration-source-verdict-047
- Worker: slot-2
- Attempt: e80c978e-a2c9-4cfd-990f-2b933f8ae5d2
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:59:31.362Z

## 実行結果

固定版 26d9455 と 81a55d6 をソース比較した。配布 Rust には既存 Remote Cancel の claim・result・Revert 終了処理があり、HTTP route と条件付き recovery worker に接続されている。一方、探索範囲内の Rust 本体では Remote Cancel target binding と handoff の新規 INSERT を確認できず、Rust テストは両行を直接投入している。全分岐と呼出元の照合は完了していないため、未確定箇所を保留とした。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6: 両固定版が commit として存在することを確認。ソース比較のみで、テストは実行していない。
- git show / git grep 26d9455 と 81a55d6: 指定旧ファイルの主要入口、配布 Rust の関連関数・route・worker、および binding と handoff の INSERT を探索。全分岐の比較は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/persistence/integrated-cancel-revert-readiness.ts:96,288,307,373 | 配布:crates/awop-control-plane/src/runner_remote_cancel_revert.rs:16、crates/awop-control-plane/src/runner_remote_cancel_post_revert.rs:100 | 旧版は binding の作成・同一性確認、post-Revert confirmation の保存、terminal 再照合と POST_REVERT_READY の復旧を行う。Rust は binding 作成と confirmation 保存を行うが、旧データの POST_REVERT_READY を起動後に再照合する経路は未確認。recovery の対象 SQL と terminal 呼出条件の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/integrated-cancel-revert-terminal.ts:232 | 配布:crates/awop-control-plane/src/runner_remote_cancel_revert.rs:21、crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:231 | 旧版は Revert observation の branch・method・content を照合し、binding が未準備なら終了状態を変更せず、terminal が WAITING なら失敗させる。Rust に source 照合と apply_revert はあるが、未準備・競合時の副作用と全 terminal mutation の同等性は未照合。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/integration-confirmation-evidence-repository.ts:232,262,380,397,442,476 | 配布:crates/awop-control-plane/src/runner_integration_result.rs:59 | 旧版は generation・task・execution・session・binding・snapshot を確認し、identity lock 下で Evidence の重複や同等性を判定して保存する。Rust の record は scope と発行済み command 等を確認するが、同一 ID・同等 Evidence・競合時の保存結果までの照合が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/persistence/remote-cancel-handoff-authority.ts:111,185,306,340,375,415,455 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:63,87,112、crates/awop-control-plane/src/runner_remote_cancel_terminal.rs:16 | 旧版は current source、依存 handoff、Evidence、確認済み remote observation を検査して terminal 適用を制御する。Rust に claim 時の authority と terminal source 照合はあるが、各失効条件と失敗時 mutation の対応は未確定。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/persistence/remote-cancel-handoff-contract.ts:18,115,135,176,190,197 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:235、crates/awop-control-plane/src/runner_remote_cancel_result.rs:367 | 旧版は repository のエラー、状態、作成・遷移・結果入力を定義する。Rust の HTTP claim/result 処理は確認できたが、旧状態・エラーの各分岐と外部上の意味の対応を確認する必要がある。
- 報告（未検証）: 6 | 一部欠落 | 旧:src/control-server/persistence/remote-cancel-handoff-repository.ts:180,227,249,315,359 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:63,213、crates/awop-control-plane/src/runner_remote_cancel_result.rs:279、crates/awop-control-plane/tests/browser_auth_http.rs:5678 | 旧版は serializable transaction で handoff を作成し、回復対象列挙・送信・結果記録を行う。Rust は既存行の claim と結果保存を実装するが、crates/src・scripts・prisma・tests の固定版検索では Rust 本体の handoff INSERT は見つからず、Rust テストは直接投入している。旧 TypeScript は配布版ツリーにも残るため、Rust 配布経路での新規作成欠落として判定する。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/persistence/remote-cancel-handoff-runtime.ts:66,156,178,202,280 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:87,235、crates/awop-control-plane/src/runner_remote_cancel_result.rs:95,138,367 | 旧版は結果入力の解析、Runner authority、digest と Evidence identity を扱う。Rust は claim/result と digest の処理を持つが、古い session・generation・結果の拒否条件と失敗後の副作用を個別照合する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/remote-cancel-handoff-support.ts:44,48,146,176,294,400,498,524 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:112、crates/awop-control-plane/src/runner_remote_cancel_result.rs:138 | 旧版は入力フィールド制限、秘密値や URL 等の検査、保存行の解析と identity 検査を共通化する。Rust は関連行を読み取るが、危険文字列・保存済み不正値の全拒否条件は未照合。各 parser と呼出元の証拠が必要。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/remote-cancel-target-binding-repository-contract.ts:9,14,33,42,49 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:112、crates/awop-control-plane/tests/browser_auth_http.rs:5669 | 旧版は target binding の作成・読取・解決入力と repository error を定義する。Rust は既存 binding を参照するが、対応する作成・解決契約とその呼出元は未確認。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/remote-cancel-target-binding-repository-input.ts:56,77,89,105,187,276 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:112、探索範囲:crates/awop-control-plane/src | 旧版は未知フィールド、識別子、project context、作成・読取入力と保存行を検証する。Rust の既存 target 読取は確認したが、新規作成入口自体を確認できず、入力拒否の同等性は判断できない。
- 報告（未検証）: 11 | 一部欠落 | 旧:src/control-server/persistence/remote-cancel-target-binding-repository-storage.ts:97,456,508 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:112、crates/awop-control-plane/tests/browser_auth_http.rs:5669 | 旧版は canonical source から target を構成し、既存 binding を再検証して transaction 内で作成する。Rust は保存済み binding を読むが、探索範囲内の Rust 本体に target binding INSERT はなく、Rust テストは直接投入している。新規 binding 作成とその検証が配布経路で確認できない。
- 報告（未検証）: 12 | 一部欠落 | 旧:src/control-server/persistence/remote-cancel-target-binding-repository.ts:53,79,108,125,134,247 | 配布:crates/awop-control-plane/src/runner_remote_cancel_claim.rs:112、探索範囲:crates/awop-control-plane/src | 旧版の Prisma repository は create・transaction 内 create・read・resolve を提供し、別途 in-memory 実装もある。Rust には既存行の読取があるが、対応する新規 create・resolve と production 呼出元は確認できない。in-memory 実装の移行要否は未判定。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/persistence/runner-finalizer-command-queue.ts:399,514,642,766,808 | 配布:crates/awop-control-plane/src/runner_finalizer_queue.rs:271,366,459、crates/awop-control-plane/src/runner_workflow_finalizer_recovery.rs:23,535、crates/awop-control-plane/src/main.rs:290 | 旧版は enqueue・lease claim・結果の重複判定と永続化、失敗しても受理済み結果を保持する continuation 再試行を行う。Rust に claim・delivery・recovery があり worker は start_git_reports 条件下で起動するが、enqueue と競合・重複・旧 continuation データの全分岐は未照合。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/runner-transport/finalizer-command-queue-transport.ts:151,189,216 | 配布:crates/awop-control-plane/src/runner_session.rs:200、crates/awop-control-plane/src/runner_finalizer_queue.rs:271,459 | 旧版は claim/delivery の response parser を mutation 前に解決し、remote adapter は enqueue 後に結果未着なら UNKNOWN を返す。Rust に claim/delivery route はあるが、response 検証失敗時の副作用と UNKNOWN を介する呼出側の動作を照合する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/runner-transport/finalizer-runner-transport.ts:196,282,337,393、src/auth/server-production-runtime.ts:970 | 配布:crates/awop-control-plane/src/runner_workflow_finalizer_queue.rs:317,432、crates/awop-control-plane/src/runner_finalizer_queue.rs:271,459 | 旧版は project context・command・digest・envelope を検査し、protocol.send の結果を照合する adapter を提供し、production runtime に呼出元がある。Rust の queue 方式は確認できたが、直接 transport の構成条件と各 envelope 不一致・送信失敗時の対応は未確定。

## Follow-up

- 各保留項目について、旧版の失敗分岐から DB mutation までと、配布 Rust の対応する呼出経路・旧データ復旧経路を継続照合する。
- 新規 Remote Cancel 作成が Rust 配布経路に存在しないという探索結果を、入口となる Cancel Review の全呼出経路まで追跡して確定する。
