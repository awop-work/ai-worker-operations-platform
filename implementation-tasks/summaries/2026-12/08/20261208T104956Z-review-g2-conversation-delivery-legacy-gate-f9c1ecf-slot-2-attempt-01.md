# review-g2-conversation-delivery-legacy-gate-f9c1ecf 実行Summary

- Task: review-g2-conversation-delivery-legacy-gate-f9c1ecf
- Worker: slot-2
- Attempt: f1303fde-b6d4-48f7-b87d-bb26d7c9c0b7
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:49:56.821Z

## 実行結果

旧 Critical ゲートの各条件を現行 Rust の試験・実装と照合した。会話結果の受理、重複、再接続、承認には対応する試験がある一方、旧ゲートと同じ一連の永続化を証明しない条件が残る。指定候補の正確な版と実行結果を確認できなかったため、実装欠落とは断定せず、検証不足として報告する。

## 変更Path

- なし

## 検証

- git show 26d9455:tests/integration/awop-09-21-c14/conversation-delivery.test.ts: 旧単一ゲートのアサーションを読み取り確認。テストは実行していない。
- git hash-object crates/awop-control-plane/tests/browser_auth_http.rs: 指定候補の試験ファイルは 4ee7286ce5f97e184353c6da455e20e407644de4。既存成功記録の試験ファイル blob 3dd3db9a7ce1 とは異なる。
- git rev-parse --show-toplevel --show-prefix: 指定候補と base のディレクトリは [local path omitted] の配下であり、そこでの git HEAD は Control Plane の版を示さない。指定の ce546746 と候補の正確な内容・版の対応は確認できなかった。

## Findings

- 報告（未検証）: 旧ゲートは tests/integration/awop-09-21-c14/conversation-delivery.test.ts@26d9455:532 の単一テスト。fixture は Request を直接作り、Runner target 等を差し替えているため、全経路が本番 HTTP composition の試験という意味ではない。
- 報告（未検証）: 旧:562–575 は Web 開始が QUESTION と SENT を返し、同じ入力の再送が同一 command・message ID と REPLAY を返し、message 1、command 1、result 0 を保つことを要求。候補 browser_auth_http.rs:3944–4037 は Web POST、PENDING と claim を検証するが、開始の同一入力再送と行数の組は確認できず、検証不足。
- 報告（未検証）: 旧:577–609 は Web 結果 ACCEPTED、CLI follow-up SENT、CLI read PENDING、message 2・command 2 を要求。候補 browser_auth_http.rs:4039–4080 は Web 起点の result ACCEPTED・DUPLICATE、APPLIED 1 件と表示 COMPLETED を検証するが、CLI 起点の送信・PENDING と件数を同一経路で示す証拠は未確認。
- 報告（未検証）: 旧:610–650 は composition 再構成後に CLI command を claim、結果 ACCEPTED、CLI read COMPLETED と同じ idempotency key、別 owner の CLI read 拒否、最初の結果の DUPLICATE を要求。候補 browser_auth_http.rs:8940 の reconnect は再構成した router と replacement session による同一 command の再取得を検証するが、CLI read と別 owner 拒否、再取得後の完了は対応が未確認。
- 報告（未検証）: 旧:651–681 は古い Web 開始 replay を STALE とし、message 2・command 2・result 2 を維持、履歴 2 件を結果取得 1 回で返し、別 Project の操作読取を null とする。候補 browser_auth_http.rs:3731–3764 は別 Request の非公開会話を 404 にするが、旧操作の project-scoped read と古い replay の同等証拠は未確認。履歴の SQL 取得回数 1 は旧テスト固有の実装性能条件であり、提示された現行 requirements/09-interface-and-artifacts.md には同じ問い合わせ回数を要求する記述は確認できない。
- 報告（未検証）: 旧:683–708 は Runner OFFLINE 時に WAITING / RUNNER_OFFLINE を返し、対応 command を作らない。候補 browser_auth_http.rs:3926–3942 は準備前に Web POST が成功し replyState UNSENT となることを確認するが、OFFLINE と command 0 を直接証明しない。旧 WAITING の表現自体は現行仕様で同名・同形式を要求すると確認できない。
- 報告（未検証）: 旧:710–735 は別 owner の claim が EMPTY、正しい owner が CLAIMED、その結果を送れることを要求。runner_conversation_claim.rs:199–233 に owner と actor の照合があるが、候補でこの具体的な DB 付き否定・肯定対の実行証拠は未確認。
- 報告（未検証）: 旧:737–821 は旧 session claim 後の再接続で旧 session 結果を拒否し FAILED に記録、新 session が同じ operation ID を引き継ぎ、同じ result を ACCEPTED、次に DUPLICATE とする。候補 browser_auth_http.rs:8940–8999 は既存 FAILED 行を直接作って同じ command と session の移替え、旧 session claim 拒否を検証するが、旧 session の結果拒否から新 session の受理・重複までを通していない。FAILED 行という旧内部表現を現行仕様が必須とする根拠は確認できない。
- 報告（未検証）: 旧:823–859、981–995 は DB generation 0 に対する偽 generation 1 の結果を拒否し、claim EMPTY、偽結果を保存しないことを要求。候補のこの会話結果に対する同じ実DB試験は未確認。最終結果 ID 5 件・command 6 件は旧シナリオの累積行数であり、それだけを独立した現行仕様とする根拠は確認できない。
- 報告（未検証）: 旧:862–895 は requester approval が対象 contract version を返し、同じ入力の再送が同一 approval ID を返す。候補 browser_auth_http.rs:6530–6576 は承認 replay の完全一致、承認 1 件・audit 1 件、オンライン時の approval command を検証する。候補での試験成功は未確認。
- 報告（未検証）: 旧:905–977 は承認後の初期 Task Plan CREATED、approval・plan・group・task 各 1 件、approval command claim と TASK_CONTRACT_APPROVAL、結果 ACCEPTED・APPLIED・DUPLICATE、group・task 各 1 件維持を要求。候補 browser_auth_http.rs:6530–6576 は approval と claim、同:6580–6628 は SAFE_STOPPED approval result の受理・重複を検証する。成功した approval result と、その前後の初期 plan・group・task の同一シナリオの証拠は未確認。旧テストは plan を直接作ってから approval result を送るため、実際の AI による計画生成まで証明しない。
- 報告（未検証）: 実装の手掛かりとして、runner_conversation_delivery.rs:391–401 は初期計画の検証・適用へ分岐し、request_conversation_write.rs:322–381 は既存入力と replay を扱う。ただし静的な存在だけでは各条件の正しさや production wiring の完了を証明できない。現時点で欠落が確認された実装は特定できていない。
- 報告（未検証）: 既存記録 AWOP-09-21-C14/20261208T011508Z-coordinator-browser-rollback-and-plan-ci-candidate.md は blob 3dd3db9a7ce1 の session_http_matches_cookie_csrf_and_persisted_transition が専用 PostgreSQL で 1 成功・skip 0 と報告する。候補の blob は別なので、これを候補の成功結果として扱えない。旧単一ゲート外の rollback は 20261207T051540Z-coordinator-conversation-rollback-restart.md に別途成功記録がある。
- 報告（未検証）: requirements/09-interface-and-artifacts.md:35、113、136 は Web と CLI の会話、CLI 操作の認可・永続化、および両入口からのチケット化を要求する。旧ゲートの正確なステータス名、行数、問い合わせ回数のすべてが現行仕様という意味ではない。

## Follow-up

- 候補 v12 の Control Plane 内容を固定する tree または commit と、その blob 4ee7286ce5f97e184353c6da455e20e407644de4 に対応する既存実DB実行結果を提示する。
- 未確認条件を最小限で埋めるには、認証済み Web・CLI の実DB試験で、開始 replay と行数、CLI 送信・PENDING・COMPLETED と別 owner 拒否、古い replay・別 Project 読取、OFFLINE 時の command 不在を確認する。
- 同じ実DB試験または小さな独立試験で、旧 session 結果拒否後の同一 operation 再 claim・結果受理・重複、偽 generation の claim／結果拒否と保存なしを確認する。
- 承認 replay と成功した approval result の受理・重複を、初期 plan・group・task 各 1 件の永続状態と結び付ける。既存の成功ケースが固定候補に対応すると確認できた部分は再実行しない。
