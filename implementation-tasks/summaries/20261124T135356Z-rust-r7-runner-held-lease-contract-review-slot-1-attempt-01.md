# rust-r7-runner-held-lease-contract-review 実行Summary

- Task: rust-r7-runner-held-lease-contract-review
- Worker: slot-1
- Attempt: fbe93a36-8f15-459a-b957-badf65085a37
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-24T13:53:56.935Z

## 実行結果

固定 v1 の Lease heartbeat が成功した場合、Control Plane の ingress 処理時点で対象 Execution の HELD Lease が有効だったことは確認できる。ただし、公開応答は空の 204 で、Lease の期限や一定期間失効しない保証を返さない。したがって、この応答だけから起動前に使える期限付きローカル grant を安全に構成する根拠は確認できなかった。さらに通常の Lease heartbeat は Execution が STARTING の間は拒否される。Command Outbox の実装と route dependency の最終的な production wiring は指定 read scope 外のため、完全な経路確認は未了。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: control-plane: 26d945574c212d03804845a25b5774eaf7e9a23f; protocol: a716dbb4c07967feb1737922408bedfc794b4164; runner: 84ab9b88b281af2aac237c1239f0b1e0951f273a; spec: c4d13d8b6f978d3d35b925a8e8166bbf2c3d4699

## Findings

- 報告（未検証）: 観察: commands/claim は v1 入力を検証し Bearer credential で Runner、Session、Restore Generation を認証して claim を呼ぶ（control-plane: src/app/api/runner/v1/commands/claim/route.ts:33、src/control-server/runner-transport/task-transport.ts:1071、:1112）。claimNext はその三つの識別子を受け、CLAIMED、EMPTY 等を返す（同 :1124）。公開 CLAIMED 応答にある claimExpiresAt は Command Claim の期限であり、Lease の期限ではない（protocol: schemas/runner/transport.schema.json:966、runner-api/task-transport.ts:167）。固定 v1 Command envelope 自体にも Lease 期限はない（schemas/runner/transport.schema.json:27）。
- 報告（未検証）: 観察: messages route は公開 schema を検証し、envelope の Runner と Generation、message の Session を認証後、payload digest と identity を照合して ingress に渡す。成功は空の 204、失効・拒否は 409、認証失敗は 401、利用不能は 503（control-plane: src/app/api/runner/v1/messages/route.ts:34、src/control-server/runner-transport/task-transport.ts:1081、:1151; protocol: openapi/runner-task.yaml:73）。
- 報告（未検証）: 観察: scoped ingress は DB で現在の credential、Runner、CONNECTED Session、current Restore Generation を確認し、Project、ACTIVE Repository、Task と Task-Repository 関係、Execution の Runner・Session・Generation を照合する（control-plane: src/control-server/runner-transport/task-transport.ts:1930、:2093、:2114、:2183）。さらに Execution の Claim に結び付く同一 Project・Task・Runner・Session・Generation の Lease を検索し、通常処理では ACTIVE Claim、HELD かつ受信時刻より後の Lease expiry、ACTIVE Runner Binding、ALLOWED Repository Binding、ACTIVE Membership と TASK_EXECUTE permission を要求する（同 :2222、:2237、:2272、:2297、:2310）。Result の safe-stop／replay には RELEASED または期限切れを扱う限定例外があるため、任意の Result への 204 を HELD 証明と扱えない（同 :2153、:2225、:2300）。
- 報告（未検証）: 観察: Lease heartbeat は taskId と executionId を payload と envelope 間で照合し、上記 scoped authorization の後に保存済み expiresAt−renewedAt から期間を算出し、HELD・Session・Generation・version を条件に更新する。ただし時刻条件によって更新せず成功する経路もある（control-plane: src/control-server/runner-transport/task-transport.ts:3327、:3361、:3376、:3399）。204 は ingress での成功を示すが、期限、最小残存期間、取消し不能期間を公開していない。応答遅延や直後の失効もあるため、受信時刻から固定秒数を足して grant を作る根拠にはならない。
- 報告（未検証）: 観察: heartbeat は STANDARD ingress に分類され、Execution が RUNNING でなければ拒否される。STARTING での例外は最初の Result または限定 WAITING event であり、Lease heartbeat は含まれない（control-plane: src/control-server/runner-transport/task-transport.ts:2156、:2222）。したがって起動前の STARTING 状態で heartbeat を proof として使えるとは限らない。
- 報告（未検証）: 観察: CLI task read は割当 Task の表示・適格性 projection を返し、Lease expiry を返さない（control-plane: src/control-server/task-assignment/cli-task-read-production.ts:505、:739）。CLI receipt の ACCEPTED／DUPLICATE は executionId と taskStatus を返すだけで、DUPLICATE は既存 operation を読んで返すため現在の HELD 証明にはならない（control-plane: src/control-server/task-assignment/cli-task-receipt-production.ts:477、:1225; protocol: runner-api/runner-cli-task-contract.ts:135）。受領操作は利用者の明示意思を要し、単なる照会の代替にはできない（spec: requirements/06-task-assignment.md:39）。
- 報告（未検証）: 観察: Rust InstalledTaskAuthority は独立した登録・credential・Session・consent と、全 scope に一致し monotonic deadline 未満の HeldLease を要求する（runner: crates/awop-runner/src/runtime/installed_task_authority.rs:11、:31、:60）。WorktreeHost は準備前後に同じ認可を再確認し、欠落や失効で発行を拒否する（runner: crates/awop-runner/src/runtime/worktree_host.rs:53、:91、:119）。この interface が必要とする期限付き証拠を固定 v1 応答から導く実装根拠は確認できなかった。
- 報告（未検証）: 観察: Rust は Lease heartbeat に exact scope を送り、空の 204 のみを成功と解釈し、成功後にも Session を再確認する（runner: crates/awop-runner/src/transport/message.rs:31、:978、:1074）。scheduler は10秒間隔で送信し、60秒更新不能で loss とするが、start_lease は送信成功前にローカル時刻を記録するため、それ自体はサーバーの HELD 証明ではない（runner: crates/awop-runner/src/transport/heartbeat.rs:6、:141、:213、:244）。要件の60秒停止規則は更新不能時の運用規則であり、未失効を保証する grant ではない（spec: requirements/05-local-runner.md:94）。
- 報告（未検証）: 提案: 固定契約のままでは期限付き grant を推測せず fail closed とする。正常起動へ接続する最小の互換経路を判断するには、STARTING 時に利用可能な authoritative proof、または既存 204 に対する明示的な最小有効期間・早期失効・時計／遅延の保証と、その保証に基づく monotonic deadline の根拠が必要。これらがない限り、Claim expiry、一般 heartbeat、CLI status、受領結果を Lease expiry の代用にしない。

## Follow-up

- Command Outbox の claimNext 実装と route dependency の production composition を読むための追加 read scope、または該当固定 revision の証拠を提供する。
- STARTING 時の Lease proof と、成功した Lease acknowledgement 後の有効期間・早期失効に関する既存の正式な保証があれば、その文書と対象 revision を提供する。
