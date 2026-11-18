# runner-transport-error-boundary-review-20261104 実行Summary

- Task: runner-transport-error-boundary-review-20261104
- Worker: slot-1
- Attempt: cc5f2bd7-6777-42bb-bfcc-f37350d0df8d
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T18:09:10.743Z

## 実行結果

現行の生成・分類箇所と、Session、送信、Journal の主要な境界を確認した。分類を単純に削除すると、注入された callback が投げた既存の正規 Transport error の伝播や、Journal 内の失敗処理が変わる。ユーザー画面への最終的な変換と、識別子を廃止した場合の外部契約は指定範囲内の証拠だけでは確定できない。

## 変更Path

- なし

## 検証

- 指定された read scope 内の rg、cat、sed、nl による静的調査: 実施。制約に従い、テスト、ネットワーク接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測: src/transport/transport-session-contract.ts:29-96 に17種類の code、固定の安全な英文 message、任意の固定 field、factory と判定関数がある。src/tagged-error.ts は Error の name や code の形だけでなく WeakMap の実体で識別するため、同じ属性を持つ偽の Error は一致しない。code と message の正確な対応は同 contract の 62-85 行が現状の正本であり、入力値や callback の例外内容は含めない。
- 報告（未検証）: 観測: 生成箇所は src/transport/transport-session.ts、transport-session-protocol.ts、transport-session-authority.ts、transport-session-artifact.ts、heartbeat-lease.ts、src/execution/runner-task-ingress.ts、runner-task-ingress-parsing.ts、runner-finalizer-ingress.ts、src/initial-analysis/command.ts、result-transport.ts、runner.ts にある。contract は RunnerTransportValidationError の別名も公開し、transport-session.ts は factory と型を再公開している。
- 報告（未検証）: 観測: src/transport/transport-session.ts:272-298、481-511、782-800 は credential inspect、connector、artifact composition の例外を分類する。inspect は正規の CREDENTIAL_UNAVAILABLE だけを通し、それ以外を AUTHENTICATION_REJECTED に変換する。connector は正規 Transport error をそのまま通し、その他を TRANSPORT_CONNECT_FAILED に変換する。artifact composition も正規 Transport error を通し、その他を ARTIFACT_SECRET_SCAN_REQUIRED に変換する。これらは注入境界であり、単に error.code や message を信頼すれば偽装や情報露出の挙動が変わる。
- 報告（未検証）: 観測: src/transport/transport-session-artifact.ts:112-150 は snapshot 内の正規 Transport error を再送出し、他の例外や digest 不一致を ARTIFACT_SECRET_SCAN_REQUIRED に変換する。src/initial-analysis/command.ts:170-179 は digest 検査で正規 Transport error を再送出し、その他を INVALID_MESSAGE に変換する。例外が発生し得る式と検査結果の判定を分離すれば、これらの局所的な分類を減らせる可能性がある。
- 報告（未検証）: 観測: src/execution/runner-task-ingress.ts:415-494 の Journal 境界は OperationJournal error と正規 Transport error を再送出し、その他を process-start-rejected の disabled result に変換する。ここには Journal callback の実行、記録結果の解析、checkpoint 復元が含まれる。すべての例外を同一扱いにすると、INVALID_MESSAGE 等の伝播、Journal error、再実行と復旧の意味が変わり得る。
- 報告（未検証）: 観測: src/transport/transport-session.ts:363-432 の順序は、active Session、入力 Session ID、現在の restore generation、message、envelope identity、kind、credential、Project scope の順。現在 generation が Session と異なる場合は Session を失効させる一方、envelope の generation 不一致は RESTORE_GENERATION_MISMATCH として拒否する。credential authorization の失敗は失効、Project scope の拒否は PROJECT_SCOPE_DENIED であり、前者と同じ失効処理にはならない。
- 報告（未検証）: 観測: src/transport/transport-session.ts:231-255、481-553 は、送信が明示的に invalidateSession:false を返した場合だけ失敗後も Session を維持し、例外や不正な応答では失効して TRANSPORT_SEND_FAILED にする。再接続は credential 確認後に新しい ID を発行し、候補の検証成功後に新 Session を昇格、旧 channel を閉じる。connector 失敗や schema 不一致では旧 Session を維持し、不正な候補 channel は閉じる。credential 確認失敗時は先に既存 Session を失効する。
- 報告（未検証）: 観測: src/execution/runner-finalizer-ingress.ts:85-101、182-203、208-236 は送信失敗を TRANSPORT_SEND_FAILED に変換し、成功または重複受理後に通知済みとして記録する。pending result と generation の検証順序は再送安全性に関係する。src/initial-analysis/result-transport.ts:94-171 も Session と scope を検証してから Result を送り、送信例外を TRANSPORT_SEND_FAILED に変換する。sendMethod の欠落も同じ try 内なので、最終的には TRANSPORT_SEND_FAILED となる。
- 報告（未検証）: 観測: 指定された production 範囲では Transport error の直接分類は上記の箇所であり、固定 message が直接観測可能なエラー文字列である。画面向けの Transport code から表示文言への変換は、この範囲では確認できなかった。別の HTTP transport code や initial-analysis の safe result code は存在するが、Transport error の画面表示への対応付けを示す証拠ではない。
- 報告（未検証）: 観測: requirements/05-local-runner.md:102-125、139-143 は再接続時の安全確認、同一 Runner と新しい Session、旧 Execution・失効 Runner の更新拒否、重複処理防止を要求する。個々の Transport error code や英文 message を正式要件として固定する記述は、同文書からは確認できない。
- 報告（未検証）: 提案: まず内部検証を局所的な明示結果にし、throw と catch の範囲を狭める。credential inspect、connector、artifact composition、Journal callback の各境界では、正規の失敗をどう安全に返すかをその Port 自体で明示する。外部から渡る任意の例外の code、name、message で分類しない。境界で必要な code と安全な message を直接生成する普通の Error または明示結果に置き換え、同等の tag、registry、class、export 専用 module は作らない。
- 報告（未検証）: 提案: 現行では任意の注入 callback が正規 factory で作ったどの Transport error も connector や artifact composition 経由で通せる。この完全な挙動と、識別可能な例外 family の廃止を同時に守るには、callback 側と受け側を明示結果へ同時移行するなど、Port 契約の変更が必要となる。単なる catch の削除や例外の一律変換は同等ではない。Journal についても、callback と結果解析の失敗を個別に扱う設計を検証してから変更する。
- 報告（未検証）: 観測: 関連テストは tests/unit/awop-05-05-transport-session の connection-and-handshake、message-authorization、rotation-recovery と fixtures、tests/unit/awop-09-09-automatic-artifact-snapshot.test.ts、awop-09-19-c11-finalizer-production-session.test.ts、awop-09-21-c12/transport.test.ts、awop-05-08-runner-entrypoint.test.ts、tests/integration/awop-10-05-c0-runner-reauth-credential.test.ts と awop-12-05-runner-faults.test.ts。現行テストの多くは identity predicate に依存するため、安全な code/message、状態、操作順序、再送結果を直接検証する形への更新が必要。特に偽装例外、正規例外を投げる callback、Journal callback と checkpoint 復元の失敗区別は変更時の確認対象となる。

## Follow-up

- 指定範囲外の呼び出し側や画面への最終 mapping、公開契約・正式 Ticket の受入条件は未確認。完全な利用箇所と互換性の判断には、それらを対象に含めた追加調査が必要。
- 変更時には、正規 Transport error を注入 callback が送出する既存挙動を明示結果へ移行できるか確認し、成功・失敗・Session 失効・再送の各経路で対象テストを実行する。Integration テストの実行条件と CI 収集状況も別途確認する。
