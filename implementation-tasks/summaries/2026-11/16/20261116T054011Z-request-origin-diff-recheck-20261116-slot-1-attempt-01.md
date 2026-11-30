# request-origin-diff-recheck-20261116 実行Summary

- Task: request-origin-diff-recheck-20261116
- Worker: slot-1
- Attempt: 61a5730d-9eb0-44b3-8949-9dcb916faac8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-16T05:40:11.076Z

## 実行結果

両patchを取得し、永続化とルートの主要なエラー分類・rollback経路を比較した。通常の内部エラーについて、認可判定、rollback、応答分類の変更は確認できなかった。一方、patchの出力が途中で切り詰められたため、両patchの全変更を確認したとは断定できない。

## 変更Path

- なし

## 検証

- Read-only inspection of both specified patch files and scoped source files: 両patchは取得できたが、全体出力は切り詰められた。関連箇所を追加抽出して確認した。テスト、DB、外部サービスへの接続は実行していない。

## Findings

- 報告（未検証）: 観測: 以前のRequest Planとconversation storeのエラーは、ともにErrorのcodeプロパティで分類されていた。現在はそれぞれ既知のmessageと公開されたSymbolをcauseに持つErrorを認識する。Planエラーのfieldと独自name、storeエラーの独自nameも失われる。根拠: 両patch、src/control-server/request/request-plan-errors.ts、src/control-server/request/request-conversation-store-contract.ts。
- 報告（未検証）: 観測: 永続化のtransactionは以前もcodeが文字列のErrorを再送出し、現在も再送出する。新しい内部Plan・storeエラーは各識別関数で再送出され、未知の例外はstore unavailableになる。rollbackOnの同一性判定、予約の再検証、applyとAPPLIED更新を同じtransaction内で行う構造は維持されている。根拠: src/control-server/persistence/request-conversation-operation-repository.ts:418、同:1152、および両patch。
- 報告（未検証）: 観測: ルート側のpatchは既存のcode参照を残し、codeがundefinedの場合に新しいPlanエラーの識別を追加している。runner transportも同様にstoreエラーを追加認識する。内部エラーの分類を維持するための変更であり、確認した差分には認可条件の変更はない。根拠: request-plan-native-errors-v2-20261116.patchの各route-implementationおよびroute-support、src/control-server/runner-transport/request-conversation-transport.ts:211。
- 報告（未検証）: 観測: 注入された依存が既知のcodeを持つ例外を投げる場合、以前から分類対象であり、現在もcodeが優先される。現在は依存が公開Symbolをcauseに指定したErrorも生成できるため、識別子は非公開の発行記録ではない。これはプロセス内の依存による例外の話であり、リモート入力がJSON等から同一Symbolを生成して例外を偽装できることを示す証拠はない。
- 報告（未検証）: 観測: たとえばcodeのないErrorに既知のmessageだけを付けても、以前も現在も該当するPlan分類にはならない。現在は正しいcause Symbolを加えると分類される。これは依存注入された例外に対する分類の変化であり、確認した範囲では通常のリモート入力による応答分類や認可の変化を示さない。

## Follow-up

- 両patchの全hunkを出力制限に収まる分量で再確認し、今回確認した以外の挙動変更がないか確定する。
