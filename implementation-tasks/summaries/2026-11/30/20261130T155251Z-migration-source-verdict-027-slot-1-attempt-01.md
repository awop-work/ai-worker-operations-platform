# migration-source-verdict-027 実行Summary

- Task: migration-source-verdict-027
- Worker: slot-1
- Attempt: 5c27ec8f-9a39-4455-9da8-677315fd7115
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:52:51.738Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを比較し、15 ファイルすべての入口を確認した。Rust の Request ルートは Browser 認証設定がある通常起動で接続される。全分岐と失敗時の副作用の照合は完了していないため、対応が断定できない項目は保留とした。

## 変更Path

- なし

## 検証

- git show / git grep / git ls-tree を使用した固定 SHA のソース比較: 読み取り専用で実施。製品・テストの実行や外部接続は行っていない。

## Findings

- 報告（未検証）: 1 | 旧試験・ライブラリ限定 | 旧:scripts/load/staging-database-measurement-contract.ts:237 | 配布:scripts/load/staging-database-measurement-contract.ts:237、scripts/load/staging-database-measurement.ts:13 | 明示 opt-in、loopback の awop_test、専用 schema、実行上限、証跡集約と cleanup 検証を定義する負荷測定用契約。両 SHA の blob は同一で、配布版でも TypeScript の測定コードと試験から参照される。製品の通常起動機能ではない。
- 報告（未検証）: 2 | 保留 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/approval/route-implementation.ts:131 | 配布:crates/awop-control-plane/src/request_approval.rs:137 | 旧は CSRF、依頼者認可、restore generation、版指定と idempotency を検査し承認する。Rust は承認、Request 更新、監査、条件付き command 保存を同一 transaction に入れる。旧の dispatch 拒否時に承認が残るか、オフライン時の副作用と replay 条件は旧下位層との照合が必要。
- 報告（未検証）: 3 | 対応確認 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/approval/route.ts:3 | 配布:crates/awop-control-plane/src/browser_requests.rs:635 | 旧の承認 POST の公開入口に対応する Rust handler を登録している。handler 自体の未確定事項は 2 に記載。
- 報告（未検証）: 4 | 保留 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/conversation/route-implementation.ts:123 | 配布:crates/awop-control-plane/src/request_conversation_read.rs:568、crates/awop-control-plane/src/request_conversation_write.rs:565 | 履歴 GET、メッセージ追加と retry POST の入口がある。Rust は追加を commit 後に recover するため、後段失敗でもメッセージが残り得る。旧の dispatch 拒否・retry・質問回答と旧データの全分岐について、旧下位層と Rust の照合が必要。
- 報告（未検証）: 5 | 対応確認 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/conversation/route.ts:3 | 配布:crates/awop-control-plane/src/browser_requests.rs:630 | 旧 GET・POST と同じ conversation パスに Rust の read・write を登録している。機能の未確定事項は 4 に記載。
- 報告（未検証）: 6 | 対応確認 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/plan/review/route.ts:3 | 配布:crates/awop-control-plane/src/browser_requests.rs:636 | 旧 plan review POST の入口に Rust revision handler を登録している。revision の失敗分岐の照合は 7 に記載。
- 報告（未検証）: 7 | 保留 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/plan/route-implementation.ts:111 | 配布:crates/awop-control-plane/src/request_plan_read.rs:212、crates/awop-control-plane/src/request_plan_revision.rs:60 | plan の閲覧、未作成時の null、review 要求、版競合・権限検査と command 登録がある。Runner 不在時の結果、旧の dispatch 拒否後の状態、全 error mapping は旧 control 層との比較が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/plan/route-serialization.ts:76 | 配布:crates/awop-control-plane/src/request_plan_read.rs:112、crates/awop-control-plane/src/request_plan_revision.rs:147 | task の公開フィールド、plan と review control state を構築する対応箇所は確認した。旧の入力レコード検証と Rust の DB 行検証は同一ではないため、旧保存データの各境界値と不正時の応答の比較が必要。
- 報告（未検証）: 9 | 対応確認 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/plan/route.ts:3 | 配布:crates/awop-control-plane/src/browser_requests.rs:629 | 旧 plan GET の公開入口に Rust read_plan が登録されている。内容の未確定事項は 7 と 8 に記載。
- 報告（未検証）: 10 | 一部欠落 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/route-implementation.ts:93 | 配布:crates/awop-control-plane/src/browser_requests.rs:583、crates/awop-control-plane/src/request_mutations.rs:150 | 依頼者の詳細 GET、版指定の遷移・撤回は対応箇所がある。旧 GET は APPROVED の契約版取得が null なら Request 本体を返すが、Rust は該当版がない場合 Unavailable を返す。旧データでこの分岐に到達する条件と変更・撤回の全失敗時副作用は未確認。
- 報告（未検証）: 11 | 対応確認 | 旧:src/app/api/projects/[projectId]/requests/[requestId]/route.ts:3 | 配布:crates/awop-control-plane/src/browser_requests.rs:623 | 個別 Request の GET・PATCH・DELETE を Rust ルーターに登録している。handler の差異は 10 に記載。
- 報告（未検証）: 12 | 保留 | 旧:src/app/api/projects/[projectId]/requests/route-implementation.ts:607 | 配布:crates/awop-control-plane/src/browser_requests.rs:547、crates/awop-control-plane/src/request_mutations.rs:253 | 公開済み一覧と本人の非公開一覧、空 Request 作成、envelope 検証、idempotency による ID 生成、監査の対応箇所がある。旧の作成衝突後の再読込、一覧の不正データ時の失敗、認可失効と監査・ログの全分岐は未照合。
- 報告（未検証）: 13 | 保留 | 旧:src/app/api/projects/[projectId]/requests/route-input.ts:73 | 配布:crates/awop-control-plane/src/request_mutations.rs:253、crates/awop-control-plane/src/request_approval.rs:236 | 識別子、JSON、空の作成 body、session restore generation の検査に対応箇所がある。識別子の文字・長さ、各 body の厳密なキー集合、セッション不正時の全境界値は Rust の共通 validator と照合が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/app/api/projects/[projectId]/requests/route-serialization.ts:166 | 配布:crates/awop-control-plane/src/browser_requests.rs:137、crates/awop-control-plane/src/browser_requests.rs:336、crates/awop-control-plane/src/browser_requests.rs:499 | Request、契約版、承認、evidence の公開 projection と no-store エラーの対応箇所がある。旧は一覧の projection が不正なら全体を失敗させる一方、Rust は一部の不正行を読み飛ばす箇所がある。到達可能な旧保存データと conversation を含む全 serializer の比較が必要。
- 報告（未検証）: 15 | 対応確認 | 旧:src/app/api/projects/[projectId]/requests/route.ts:3 | 配布:crates/awop-control-plane/src/browser_requests.rs:620 | collection の GET・POST を Rust ルーターに登録している。Browser 設定がある場合、crates/awop-control-plane/src/main.rs:195 と http.rs:157、181 を経て通常起動に接続される。機能の未確定事項は 12 に記載。

## Follow-up

- 旧 request-plan-control、request-api、永続化層と Rust の各 transaction・Runner admission を固定 SHA で追跡し、保留した旧データ、失敗後の副作用、認可失効、replay 分岐を照合する。
