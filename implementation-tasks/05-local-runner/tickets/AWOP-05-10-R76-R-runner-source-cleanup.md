# AWOP-05-10-R76-R: Runnerの必要な未公開差分を残す

- 状態：DONE
- 所有Repository：awop-runner
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：9a1fc10fa08f56278f3e9ad58be28cbb6679a95b
- Integration target：origin/main
- 優先度：P1
- 見積もり：0.3人日
- 対応要件：親R76のSource整理、requirements/05-local-runner.md
- 依存：AWOP-05-10-R74-R、AWOP-05-10-R74-RV（DONE）

## Write Scope

- `src/installation/installation-lifecycle.ts`
- `src/runtime/runner-conversation.ts`
- `src/transport/task-transport-http.ts`
- `src/transport/transport-session-contract.ts`
- `src/transport/transport-session.ts`
- `src/runtime/cli-adapters/conversation-path-boundary.ts`
- `tests/unit/awop-05-08-runner-installation-lifecycle.test.ts`
- `tests/unit/awop-05-11-c2-task-transport.test.ts`
- `tests/unit/awop-09-21-c3-runner-conversation.test.ts`
- `tests/unit/conversation-path-boundary.test.ts`
- `dist/local-source-cleanup/`（sanitized判断handoff）

## 目的

必要な未公開安定性・パス検査の修正を残し、旧metadataと重複Sourceを処分対象にする。

## 受け入れ条件

- [x] 13 review入力の個別判断を記録し、update時の常駐終了待ち、一時通信エラーと本当のSession失効の区別、再接続後に保持したWeb返信、相対Path直後の日本語句読点の必要な既存差分を作業ツリーへ戻す。
- [x] 最新nested integration test discovery、成功したアンインストールTest、class-free Source、安全停止とsession/generation/owner/許可範囲外Path防止を保持する。古いTest全体で陽性系を消さない。
- [x] package/lock version0.1.33は未公開配布metadata候補として provenanceを判断する。現行0.1.31に新versionを書かず、同じfileの旧test scriptや空白差分は処分する。配布版更新は今回対象外で、必要な後続version条件をhandoffに残す。
- [x] 対象unit・typecheck・対象lint・diff check成功、再接続否定系/失効、安全パスの拒否を保持。AI呼出、インストール、再起動、公証、配布はしない。

## Coordinator確認

attempt1を回収、10ファイルの実差分をレビュー。Session失効時の破棄と一時HTTP失敗の区別、Web返信のjournal保持のみ・失効Sessionへの送信拒否、generation/owner/secret/path境界、成功アンインストールTest保持を確認。13判断と最終checksum一致、99+30局所test pass/0fail/0skip、typecheck/compile/diff check成功を確認して_accept。sanitized Report/handoffは acceptance-artifacts/local-source-cleanup-r76/runner/。単発のignored検証用MJSは不要な一時ファイルとして削除し、検証結果とhashだけ保持した。Sourceや恒久Toolingとして追加しない。0.1.33 metadataは未公開候補のprovenanceだけ記録し、0.1.31とnested integration discoveryを維持。R67、実機、配布、公証、全体回帰の成功は主張しない。

## 入力とGate

仕様root acceptance-artifacts/branch-refresh-20261006/2026-10-05T15-54-05.754Z/runner/files/。review-diffs.jsonは入力minus/currentplus。既存編集の選別復元だけ行い、新しい製品機能を追加しない。R67 prepared producer/evidenceは保持、R67本体の不足を本Ticketで完了扱いしない。共有testsは本整理中だけ予約しR67を同時retryしない。

Source clean、全Worker IDLE、CP/Webと非重複Repo。入力read-only、削除はCoordinator。普通checkout、署名配布物、Commit/Push、外部AI/サービス、他Repo、Sessionには触れない。sanitized判断handoffと変更checksumを残す。
