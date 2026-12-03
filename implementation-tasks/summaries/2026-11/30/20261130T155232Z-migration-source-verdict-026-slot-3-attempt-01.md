# migration-source-verdict-026 実行Summary

- Task: migration-source-verdict-026
- Worker: slot-3
- Attempt: 0db5c3c4-c079-4f05-836c-4e6262fe7889
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:52:32.562Z

## 実行結果

固定版 26d9455 と 81a55d6 の主要経路を比較した。6ファイルすべてを取り上げたが、全分岐と通常起動への接続の照合は完了していないため、全体判定は保留する。リポジトリの変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- git show 26d9455:<対象ファイル>、git show 81a55d6:<対応候補>、git grep 26d9455/81a55d6: 固定版のソースを読み取り専用で調査。git は一時キャッシュを作成できない警告を出したが、指定したソースは取得できた。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/project-access/project-access-mutation-adapters.ts:374 | 配布:crates/awop-control-plane/src/browser_member_removal.rs:100 | 旧の通常 waiting adapter は常に例外を投げる一方、メンバー削除専用 adapter は Task と実行中 Execution を同一 transaction 内で WAITING に遷移する。配布側にも対象 Task の停止、履歴追加と binding 失効がある。削除専用 adapter は旧:src/control-server/project-access/project-member-removal.ts:319 から利用され、配布側は crates/awop-control-plane/src/http.rs:176 の members routes に接続される。状態遷移の全失敗分岐と履歴の等価性は未照合。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/project-access/project-access-mutation-contract.ts:27 | 配布:crates/awop-control-plane/src/browser_member_removal.rs:191 | 旧 contract は leave、role、permission の判定理由、Task reader、失効、waiting event、audit の port と入力を定義する。配布側には離脱時の更新・停止・失効・監査があるが、permission change と replay conflict の契約を含む全 port 相当の確認には、それぞれの配布側実行経路と失敗時の transaction 結果の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/project-access/project-access-mutation-input.ts:52 | 配布:crates/awop-control-plane/src/browser_member_removal.rs:361 | 旧は許可フィールド、data property、actor、generation、version、role、permission matrix の整合性を検証し、入力不正は mutation 側で副作用なしの拒否となる。配布側は DB の membership version と permission matrix の完全性を検査するが、HTTP 入力から各 mutation に至る検証と、matrix 不整合・未知フィールド・replay fingerprint の各分岐の対応は未確認。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/project-access/project-access-mutation.ts:322 | 配布:crates/awop-control-plane/src/browser_member_removal.rs:191 | 旧は離脱時に対象 Task を読み、必要なら waiting を発行し、Runner と Browser のアクセス失効および監査を実施する。配布側は membership 更新後、Task 停止、Runner bindings 失効、監査を transaction 内で行う。旧の role・permission 変更では権限を失う Task に waiting を発行するが、通常の旧 waiting adapter は例外を投げ、配布の role 変更も対象の進行中 Task があれば unavailable を返す（配布:同ファイル:419）。permission 変更、replay conflict と監査失敗の全経路の照合が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/runner-transport/runner-authentication.ts:547 | 配布:crates/awop-control-plane/src/runner_session.rs:274 | 旧は credential、Runner owner、接続 session と restore generation を検査する。配布側にも credential の HMAC 照合、有効期限、接続 session と現行 generation の検査があり、HTTP router は crates/awop-control-plane/src/http.rs:187 で接続する。旧の準備・確定・中止を伴う credential rotation は配布:crates/awop-control-plane/src/runner_credentials.rs:109 に、restore 時の credential 失効は配布:crates/awop-control-plane/src/restore.rs:102 に対応候補がある。旧の session 省略検証、自己失効の再試行、競合時副作用と各呼出元の等価性は未確認。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/workflow/verification-snapshot/verification-snapshot-binding-contract.ts:869 | 配布:crates/awop-control-plane/src/runner_workflow_verified_snapshot.rs:230 | 旧は validation・evaluator・impact の target、execution、contract version、result ID を照合し、完全な結果から ACTIVE binding を発行する。配布側は保存済み validation receipt と impact proof を検査し Snapshot を INSERT し、crates/awop-control-plane/src/runner_workflow_explore_continuation.rs:370 から呼ばれる。旧の trusted binding replay、入力 alias、各 validation・evaluator payload の拒否条件が配布側の上流検証で満たされるか、通常起動からの経路全体と併せて未確認。

## Follow-up

- 各保留項目について、固定版の呼出元から transaction 完了・rollback まで追跡し、旧の全入力・失敗・replay 分岐と配布側を個別に照合する。
