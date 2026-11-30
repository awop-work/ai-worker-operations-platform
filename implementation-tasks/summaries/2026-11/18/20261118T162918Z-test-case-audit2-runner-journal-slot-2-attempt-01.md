# test-case-audit2-runner-journal 実行Summary

- Task: test-case-audit2-runner-journal
- Worker: slot-2
- Attempt: cd11b745-6933-4e36-93ae-511459cfe27c
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T16:29:18.020Z

## 実行結果

固定リビジョン 8b19f239580201c5b686fb65d7850c9439cbde6f の指定21宣言を判定した。残す19、削除可1、統合後削除可1。読み取り専用の静的照合であり、テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定リビジョンと一致。作業ツリーの変更表示なし。
- CASE|tests/unit/awop-05-06-operation-journal.test.ts|70|残す|保存レコードの各状態が正しく読めなければ復旧や結果再送が止まる。近いmatrixテストは代表的な終端状態のみ。|src/journal/operation-journal-storage.ts:65; src/journal/operation-journal-contract.ts:314; tests/unit/awop-05-06-pr76-review.test.ts:87: 静的照合
- CASE|tests/unit/awop-05-06-operation-journal.test.ts|87|残す|不正な状態、欠落した実行ID、負の世代、逆転した時刻を拒否できなければ不正な履歴を受理する。近い受信テストは世代と実行IDを扱うが状態と時刻を代替しない。|src/journal/operation-journal-contract.ts:314; tests/unit/awop-05-06-idempotent-receive-replay.test.ts:128: 静的照合
- CASE|tests/unit/awop-05-06-operation-journal.test.ts|98|残す|解析中の例外や循環するintentを安全な入力エラーにできなければ、処理が例外で中断するか保存不能な入力を受理する。通常の不正フィールド検証はこの例外経路を通らない。|src/journal/operation-journal-contract.ts:225; src/journal/operation-journal-contract.ts:314; tests/unit/awop-05-06-operation-journal.test.ts:87: 静的照合
- CASE|tests/unit/awop-05-06-operation-journal.test.ts|112|削除可|検査順序と例外を投げる注入ポートを検証するケース。通常の製品生成経路は標準ファイルシステムを使い、不正メソッドの検出順序は保存・復旧の契約ではない。代替テストの追加は不要。|src/journal/operation-journal-storage.ts:25; src/journal/operation-journal-storage.ts:103; src/journal/operation-journal.ts:649; src/runtime/remote-cancel-production-host.ts:1150: 静的照合
- CASE|tests/unit/awop-05-06-operation-journal.test.ts|135|残す|作成・読取・結果記録で識別子やdigestが変わると、再送時に別操作と誤認する。近いライフサイクルテストは遷移を確認するが、この識別子保持を直接確認しない。|src/journal/operation-journal.ts:337; src/journal/operation-journal-contract.ts:730; tests/unit/awop-05-06-pr76-review.test.ts:107: 静的照合
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|127|残す|履歴の読取失敗を不存在と誤認すると、既実行操作を新規として再実行し得る。例外のcode検査自体が失敗する場合も停止を確認する。|src/journal/operation-journal.ts:298; src/journal/operation-journal.ts:351; src/journal/operation-journal-storage.ts:38; requirements/09-interface-and-artifacts.md:117: 静的照合
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|147|残す|結果保存時の書込・部分書込・rename失敗で既存Intentが壊れると、再起動後の再送で副作用が重複し得る。初回Intent失敗の182行とは保存済み履歴の有無が異なる。|src/journal/operation-journal.ts:314; src/journal/operation-journal.ts:351; tests/unit/awop-05-06-crash-recovery-faults.test.ts:182; requirements/09-interface-and-artifacts.md:117: 静的照合
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|182|残す|最初のIntentの部分書込失敗後に不完全な履歴が残ると、再起動後に安全な初回実行を妨げる。147行は既存Intentを保持する結果書込失敗を扱う。|src/journal/operation-journal.ts:314; src/journal/operation-journal.ts:356; tests/unit/awop-05-06-crash-recovery-faults.test.ts:147: 静的照合
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|207|残す|Git副作用後に例外が発生し、そのcodeをJournal内部結果と誤認すると不確定な操作を再実行し得る。通常例外のテストは再起動後の再送まで確認しない。|src/journal/operation-journal.ts:384; tests/unit/awop-05-06-intent-result-lifecycle.test.ts:118; requirements/09-interface-and-artifacts.md:121: 静的照合
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|246|統合後削除可|古いsession等で副作用が拒否された後、UNKNOWNを保存し再送時に副作用を繰り返さない必要がある。近いワークフローテストはUNKNOWNを確認するが再受信と副作用回数を確認しないため、それらを追加した後に削除できる。|src/execution/runner-task-ingress.ts:429; src/journal/operation-journal.ts:402; tests/unit/awop-05-06-idempotent-receive-replay.test.ts:69: 静的照合
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|271|残す|明示的な副作用拒否のUNKNOWN保存が失敗した場合、STARTEDを保持して再送を抑止する必要がある。246行は保存成功、147行は通常結果の保存失敗を扱う。|src/journal/operation-journal.ts:410; tests/unit/awop-05-06-crash-recovery-faults.test.ts:147; tests/unit/awop-05-06-crash-recovery-faults.test.ts:246: 静的照合
- CASE|tests/unit/awop-05-06-crash-recovery-faults.test.ts|290|残す|明示的な拒否受理を指定しない呼出しで拒否風の不正結果を受理すると、結果契約違反を隠す。指定ありのワークフローテストとは分岐が異なる。|src/journal/operation-journal.ts:402; src/journal/operation-journal-contract.ts:544; tests/unit/awop-05-06-idempotent-receive-replay.test.ts:69: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|18|残す|保留中のmetadata欠落・不正・期限切れと時計異常が重なる際、終端解決と一時停止を取り違えると復旧不能または誤った再認証要求につながる。ACK消失後の近いケースは別の分岐を通る。|src/credentials/credential-lifecycle.ts:502; src/credentials/credential-lifecycle.ts:554; tests/unit/awop-05-03-credential-lifecycle/rotation-lifecycle.test.ts:137: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|102|残す|PENDING_FINALIZE中にKeychain項目が消えた際、代替credentialなしで終端解決しなければローテーションが保留されたまま再認証へ進む。291行は解決ACK失敗後の再試行を扱い、初回成功を代替しない。|src/credentials/credential-lifecycle.ts:251; tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:291: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|119|残す|Keychainに値が残っていても権限喪失・失効・世代不一致ならfinalizeせず終端解決しなければ、失効済みcredentialを利用可能と誤認し得る。291行はKeychain欠落時の経路。|src/credentials/credential-lifecycle.ts:272; src/credentials/credential-lifecycle.ts:502; tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:291; requirements/05-local-runner.md:143: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|146|残す|期限切れで終端解決の応答が失われた際、同じhandleで再試行し、解決中の操作認可を拒否する必要がある。18行は各理由の再試行を確認するが操作認可を確認しない。|src/credentials/credential-lifecycle.ts:638; src/credentials/credential-lifecycle.ts:781; tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:18: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|178|残す|finalize失敗後のrenew再試行までにcredentialが期限切れになると、再finalizeせず終端解決する必要がある。近い期限切れテストは初回inspect時に既に期限切れ。|src/credentials/credential-lifecycle.ts:713; src/credentials/credential-lifecycle.ts:747; tests/unit/awop-05-03-credential-lifecycle/rotation-lifecycle.test.ts:609: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|202|残す|不正なrotation handleやKeychain値と一致しないAuthority metadataで復旧すると、誤ったcredentialをfinalizeし得る。欠落credentialや期限切れのテストとは入力境界が異なる。|src/credentials/credential-validation.ts:185; src/credentials/credential-lifecycle.ts:277; src/credentials/credential-lifecycle.ts:357: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|251|残す|呼出側metadataの日付が古くてもAuthorityの一致するmetadataを使わなければ、正当な更新を拒否する。266行はAuthority側metadataの欠落・不一致で停止する逆方向の境界。|src/credentials/credential-lifecycle.ts:928; src/credentials/credential-lifecycle.ts:948; tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:266: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|266|残す|更新時にAuthority側metadataが欠落またはcredential不一致ならKeychainを書き換えず停止する必要がある。似たreauthenticationテストは別の製品経路を使う。|src/credentials/credential-lifecycle.ts:928; src/credentials/credential-lifecycle.ts:957; tests/unit/awop-05-03-credential-lifecycle/reauthentication.test.ts:298: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts|291|残す|Keychain欠落中のabortまたはresolveのACK失敗後、同じ操作・handleと終端理由を保持しなければ、再試行で誤った復旧や再認証理由を返し得る。102行は初回resolve成功のみ。|src/credentials/credential-lifecycle.ts:627; src/credentials/credential-lifecycle.ts:638; src/credentials/credential-lifecycle.ts:820; tests/unit/awop-05-03-credential-lifecycle/pending-rotation-recovery.test.ts:102: 静的照合

## Findings

- 報告（未検証）: 要件参照の requirements/ は指定されたspecリポジトリ、src/ と tests/ はrunnerリポジトリを指す。
- 報告（未検証）: 指定21行を各1回報告した。統合後削除可の判定は、記載した代替テストの拡張が完了することを条件とする。
- 報告（未検証）: 隔離環境の準備およびテスト実行は禁止された範囲に含まれるため、実行結果や故障の再現は確認していない。

## Follow-up

- なし
