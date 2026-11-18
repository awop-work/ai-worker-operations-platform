# control-remote-cancel-error-design-review-20261108 実行Summary

- Task: control-remote-cancel-error-design-review-20261108
- Worker: slot-1
- Attempt: d810cf4b-bab0-434e-bb55-4e1d861d93ba
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-08T02:55:37.153Z

## 実行結果

読み取り専用で現行実装を調査し、transport 固有 Error family を明示的な結果と組み込み Error に置き換える最小案を整理した。指定された3ファイルの SHA-256 は一致した。Production composition で確認できた依存関係には transport family の stale Error を生成する経路がない一方、公開 factory を使う注入依存や外部利用者については同等性を証明できない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/runner-transport/remote-cancel-transport.ts src/app/api/runner/v1/remote-cancel/{results,post-revert-confirmations}/route.ts: 3ファイルとも契約指定の SHA-256 と一致。
- 指定されたソース、要件、Ticket、テストの静的確認: テスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 確認事実: src/shared/error-family.ts は発行済みオブジェクトの WeakSet による identity guard を提供する。src/control-server/runner-transport/remote-cancel-transport.ts:33 の factory は code を付与した Error を発行するため、同じ name・code・message を持つ偽造 Error は guard を通らない。
- 報告（未検証）: 確認事実: transport 内の生成箇所は、TTL 不正、session/generation の欠落、post-Revert 入力・確認・Runner/対象不一致の INVALID、claim 用 binding 不整合・不完全、post-Revert の依存欠落または対象 handoff 不在/不適格の UNAVAILABLE。claim では INVALID も route 上 503、post-Revert の INVALID は 400。transport 自身は stale family Error を生成しない。無効 composition の src/control-server/workflow/finalizer/remote-cancel-production-composition.ts:65 は3メソッドすべてで UNAVAILABLE を生成する。
- 報告（未検証）: 確認事実: claim route は parse 後に認証し、認証失敗を 401、それ以外の例外を 503 とする。transport の claim は handoff repository の認証済み stale Error を PAUSED/PROJECT_SCOPE_DENIED に変換し、空なら EMPTY、取得後に binding を読み command を構築する。result route は成功 204、認証失敗 401、transport または handoff repository の正規 stale を 409、その他は 503 とし、正規 repository Error の code/field は 503 本文に維持する。post-revert-confirmations route は成功 204、認証失敗 401、正規 transport INVALID を 400、その他を 503 とする。各 route は src/app/api/runner/v1/remote-cancel/ 配下の claim、results、post-revert-confirmations の route.ts にある。特に result の parse 不正を 400 に変更すると現行動作を変える。
- 報告（未検証）: 確認事実: production composition の handoff、target binding、readiness はそれぞれ専用 repository/readiness 実装で構成される。src/control-server/persistence/remote-cancel-handoff-contract.ts、remote-cancel-handoff-support.ts、remote-cancel-handoff-authority.ts、remote-cancel-handoff-runtime.ts および remote-cancel-handoff-repository.ts では stale は handoff repository family の Error として発行され、recordRunnerResult の未識別例外も repository persistence Error に変換される。readiness 実装は独自の組み込み Error や下位依存の例外を伝播する。調査した production 依存の直結経路に transport factory の使用は見つからなかったが、下位の全推移的依存や外部消費者を網羅した証明ではない。
- 報告（未検証）: 確認事実: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:263 は注入した recordRunnerResult が transport の公開 factory で stale を投げる fixture であり、現行 production repository の stale 発行経路とは異なる。ただし公開 factory によるこの注入契約は現行挙動なので、削除後にその fixture や未知の外部注入実装まで挙動を維持できるとは示せない。
- 報告（未検証）: 提案: transport の acceptPostRevertConfirmation は自身で判定する INVALID のみを discriminated outcome として返し、route がその outcome を 400、成功を 204 に対応させる。TTL 不正、claim の principal 欠落、binding 不整合、依存不在、無効 composition は組み込み Error を投げ、既存の各 route の一般 catch で 503 とする。post-Revert の principal 検査は claim の例外扱いと分け、既存の判定順序を保つ。
- 報告（未検証）: 提案: acceptResult は recordRunnerResult 呼び出しの外側で既存の handoff repository identity guard による正規 stale のみを明示的 stale outcome に変換し、route は 409 に対応させる。他の repository Error は従来どおり伝播し、route の code/field 付き 503 を維持する。任意の依存 Error の code や message は判定に使わない。claim の正規 repository stale から PAUSED への変換も維持する。これにより transport family、factory、guard、結果 route の transport stale guard を削除でき、別ファイルや新規 Error family は不要。
- 報告（未検証）: 境界条件: stale の outcome への変換は transaction が拒否され rollback した後に行う。src/control-server/persistence/remote-cancel-handoff-repository.ts:496,603 では claim の行ロック、権限と依存関係の検査後に claim を更新し、result は serializable transaction 内で識別子・attempt・有効期限と権限を照合して Evidence、結果、terminal 処理を行う。同一結果の再送処理も維持する。commit 後の integrated Revert reconciliation はそのまま transaction の外に残す。claim 後の binding 読み込みも既存どおり transaction 外であり、失敗時に claim 自体を巻き戻す設計へ変更しない。
- 報告（未検証）: 認可根拠: src/control-server/persistence/remote-cancel-handoff-runtime.ts:202 の authority 検査は active credential、接続 session、current restore generation、Project membership、許可済み repository binding、担当者と execution を照合する。result は保存済み claim session/generation と現在の権限を再検証する。requirements/05-local-runner.md:46,102 および requirements/07-conflict-and-gates.md:321,333、対象 R6 Ticket の受入条件は失効や古い attempt の拒否、Remote 確認順序を要求する。
- 報告（未検証）: 直接影響する既存テスト: tests/unit/awop-07-12-r6-remote-cancel-transport.test.ts:177 の不完全 binding、:263 の注入 factory stale、tests/unit/auth-server-runtime-owner.test.ts:363 の disabled composition の3メソッドの例外検証、tests/integration/awop-07-12-r6-remote-cancel-transport.test.ts:238 の production HTTP と専用 DB。後者は並行 claim、stale attempt の 409、Close→Delete、重複結果 204、Revert と terminal 状態を確認するが、DB 条件付き skip がある。
- 報告（未検証）: 検証提案: unit/route で正規 repository stale と、同じ code/name/message の任意 Error を区別し、それぞれ 409 と 503 になること、post-Revert の各自前 INVALID が 400、任意依存 Error が 503、disabled composition が 503 になることを確認する。専用 DB では session/generation/権限失効、旧 attempt、並行 claim、重複結果、途中失敗時の Evidence・handoff・terminal の rollback、および commit 後 reconciliation 失敗時の既存挙動を検証する。post-Revert の 400/503 と認可境界について、指定された既存 R6 unit・integration テスト内での直接検証は確認できなかった。

## Follow-up

- 実装時は公開 factory を使う注入実装や外部消費者の有無を所有者に確認し、その互換性を撤去対象として受け入れられるか判断する。
- 変更後に対象 unit と route テストを実行し、専用 PostgreSQL を用いる必須 integration gate を skip せず実施する。今回の契約では実行していない。
