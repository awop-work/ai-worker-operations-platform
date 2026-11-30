# native-error-rollback-independent-review-20261102 実行Summary

- Task: native-error-rollback-independent-review-20261102
- Worker: slot-1
- Attempt: abf69a51-89b7-4bb6-a4b7-2d6287792248
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-02T01:11:12.518Z

## 実行結果

指定範囲の現行差分と変更前の実装を照合した結果、内部シグナルの置換による確定的な正確性・セキュリティ回帰は見つからなかった。レビューは静的調査に限られ、実DB検証とproduction wiringは未確認のため、コードの受け入れを判断するものではない。

## 変更Path

- なし

## 検証

- git diff および git show HEAD で指定ソースの変更前後を比較: 完了。Coordinatorの候補patchとの直接比較ではなく、現行diffを使用した。
- 指定ソース・テストのSHA-256を調査開始時と終了時に算出: 全7ファイルで変化なし。指定された4件の短縮ハッシュとも一致した。
- unit test・integration test: 未実行。契約のread-only制約に従い、DB接続や実装の実行は行っていない。

## Findings

- 報告（未検証）: 観察: pairing-code-store.ts:792–807では、登録済みRunnerに一致するhandler結果だけをreplayとして返す。初回登録では同:814–851の条件付きconsumeまたはgeneration fenceが失敗すると例外を投げてtransactionをロールバックし、同:869–879で内部シグナルとP2034をnull、その他の未知エラーをSTORE_UNAVAILABLEに変換する。通常consumeのP2034も同:726–733でnullとなる。要件05-local-runner.md:40–44の期限・一回使用と、登録結果のreplayとの関係については、指定範囲の要件だけでは受け入れ判断をしない。
- 報告（未検証）: 観察: pairing-code-store.ts:551–557の存在しないRunnerまたは別ownerへの発行は、従来どおり同:580–584でSTORE_UNAVAILABLEとなる。再認証の条件付きconsume・generation fenceによる内部シグナルも、同:994–997で従来どおりSTORE_UNAVAILABLEとなる。P2034のみnullとなる点を含め、登録と再認証の違いは保持されている。
- 報告（未検証）: 観察: 外部から渡された同一メッセージの別Errorは内部シグナルと同一視されない。unit/awop-05-02-pairing.test.ts:795–827は実際のシグナルを捕捉して登録と再認証の変換差、および同一メッセージの別Errorがstore errorになることを確認する。ただし後者の正確なエラーコードは検証していない。
- 報告（未検証）: 観察: task-group-dashboard-display.ts:812–828の楽観競合は同一性で識別され、同:985–999で最大3回試行後にVERSION_CONFLICTとなる。P2002とP2034も別途コードで判定され、同様に最大3回試行後VERSION_CONFLICTに変換される。同一メッセージだけの別ErrorはSTORE_UNAVAILABLEとなる。unit/awop-09-03-c0-i2-task-group-display-read.test.ts:495–525は内部競合の2回目成功と3回での打ち切りを検証するが、同一メッセージの別Errorや実際のPrisma競合コードに対する試行回数の明示的なassertionは確認できなかった。
- 報告（未検証）: 未解決リスク: 両シグナルは変更前の毎回生成するErrorと異なり、モジュール全体で再利用される可変オブジェクトである。transaction実装がシグナルを捕捉して変更した場合、後続処理に変更が残り得る。特にpairing-code-store.ts:143,145–151,994–997では、捕捉側がcodeをP2034に変更すると後続の再認証失敗がSTORE_UNAVAILABLEからnullに変わる。unit/awop-05-02-pairing.test.ts:801–804はtransaction境界で捕捉可能なことを示すが、実際のPrismaが変更する証拠や外部入力から変更可能な経路は確認できず、確定的な回帰とは判定しない。
- 報告（未検証）: 実DBの未検証: integration/awop-05-02-pairing-store.test.ts:235–376には登録・replay・handler失敗時のロールバック、integration/awop-09-03-c0-i4-task-group-display-producer.test.ts:401–474にはTask関連付けとdisplay bindingの一体ロールバックがある。いずれも今回未実行であり、実PostgreSQLでの内部シグナルの伝播、競合、generation fence、再認証を含むtransactionの振る舞いは確認できていない。
- 報告（未検証）: SHA-256: src/control-server/persistence/pairing-code-store.ts = 58a3b1e09e3752e0baedca746aa1a267bad342701c66bb241b4143b80f52469d; src/control-server/persistence/task-group-dashboard-display.ts = 335363438f7229d95251c06313462f9a850386f9e742a322fe0a0b5bff484a61; src/shared/error-family.ts = 81440cb4c9435d0c2761af692c7ffbc16278ff135493c12db4686dc0eb8b4b7e。
- 報告（未検証）: SHA-256: tests/unit/awop-05-02-pairing.test.ts = 57d0e9f97dac03dde37ec4c04e5a016051c78cf6519b21e6419793a41f2537a0; tests/unit/awop-09-03-c0-i2-task-group-display-read.test.ts = d6ca7f854c14a337e502c37615f4ee24125a7153f023434c2610307b7bf53cd0; tests/integration/awop-05-02-pairing-store.test.ts = e07a7493c4b6c837b73f37296c76ff7e426d8c936acf3c2f30e1616b75b0cf4f; tests/integration/awop-09-03-c0-i4-task-group-display-producer.test.ts = 9f964ffd60eddbb0a7d2d87ce14b10f471636a4763f39a446e242cd1363cc24e。

## Follow-up

- 受け入れ判断前に、専用PostgreSQLで対象integration testと、内部シグナルによる実transactionロールバック・競合・再認証の境界を検証する。
- 必要に応じてシングルトンへのtransaction境界での変更と、同一メッセージの別Error、P2002/P2034のretry回数を対象テストで確認する。
- 候補patchとの厳密な一致、および指定範囲外のproduction wiringをCoordinator側で確認する。
