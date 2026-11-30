# decision-review-cp-runtime-owner-shape-proposal 実行Summary

- Task: decision-review-cp-runtime-owner-shape-proposal
- Worker: slot-1
- Attempt: 5a12ac6c-89b9-47e1-851d-29532154c234
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-27T18:30:19.347Z

## 実行結果

5メソッドは登録時と取得時に同じOwnerを受け入れるための意味のある共通契約であり、候補の局所的な共有を推奨する。通常のプロパティ取得・例外処理・Registry操作について、ソース上の実質的な挙動差は見つからなかった。ただし、全ての観測可能な挙動の完全一致までは証明できない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/instrumentation.ts [local path omitted] 現行は19e448b6bfc5ae113b9c35cb76361a4a596f03d6c4dc8928cf753e9effda8999、候補はcfb3a85a8cf42321bb5b0a96acde0579bcbb00903810ab557bfdfdac635acdcdで、指定値と一致。
- diff -u src/instrumentation.ts [local path omitted] 差分は非公開のメソッド名型・判定関数の追加と、2箇所の判定の置換に限られる。
- 読み取り専用のソース・テスト・指定要件・関連スキル確認: テスト、ビルド、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: 観察: src/instrumentation.ts:90の取得時と同:207の登録時は同じ5メソッドを必須とし、register、ルート依存取得、Runner transport、停止などの複数の入口がそのOwnerを使う。登録で受け入れた形を後続の取得でも認める必要があるため、単なる構文の重複ではなく同期すべき判断である。
- 報告（未検証）: 提案: 候補の非公開ヘルパーは判定順序を一箇所に集め、登録時の直接アクセスと取得時のReflect.getを呼び出し側に残す。追加のコールバックと型は負担だが、2つの境界の契約不一致を防ぐ利点が上回り、この範囲では過剰な汎用化ではない。ただし候補の文字列unionと関数内の5文字列は別々に記述され、AuthServerRuntimeOwner型との網羅性も自動保証しない。src/auth/server-runtime-owner.ts:161ではgetStateも型上必須だが、現行・候補とも実行時検査の対象外であり、共有判定を型全体の検証と解釈してはならない。
- 報告（未検証）: 観察: 両版ともobjectかつ非nullのみを受け入れ、関数値は拒否する。start、getRouteDependencies、getRemoteCancelReviewRepository、getRunnerTransportRouteDependencies、stopの順に短絡評価し、各到達プロパティを1回読む。候補は登録時にowner[method]、取得時にReflect.get(owner, method)を使い、通常のgetterやProxyのreceiverは元のOwnerのままである。
- 報告（未検証）: 観察: 登録時のgetter例外は元の例外が伝播し、取得時はtry/catchで新しい登録エラーに変換される。候補はこの違いを維持する。不正な形は登録エラーとなり、未登録の取得はundefinedとなる。process上のRegistryおよびownerプロパティの非変更可能な定義、同一Ownerの再登録、別Ownerの拒否、公開export、返却値は差分で変更されていない。
- 報告（未検証）: 未解決の限定: ヘルパーとコールバックの追加により呼び出しスタックは変わる。登録時にgetterが投げたErrorのstackや、getterがスタックを検査して値を変えるような場合は観測差があり得る。通常の値・receiver・例外種別の一致は、こうした反射的挙動までの完全同値を意味しない。
- 報告（未検証）: 観察: tests/unit/auth-server-runtime-owner.test.ts:838以降は同一Ownerの再登録、起動、公開依存の同一性、Runner transportの検証順序と不正値、停止などを確認する。一方、Ownerの5 getterそれぞれの失敗・例外・順序や異なるOwnerの再登録を網羅するものではない。tests/unit/awop-02-01-auth-server-production-runtime.test.tsは主に本番設定と構成を扱う。
- 報告（未検証）: 検証の限界: 25件の既存unit test成功と、missing・throwing・valid getter、順序、receiver、エラー結果を比較した22ケースは依頼文で提供された実行結果である。差分検証の実装・出力は指定読取範囲に提供されておらず、独立にケース内容や成功を確認できない。これらは有用な対象限定の証拠だが、全入力・スタック・将来の回帰を証明しない。正式採用時は公開入口から短絡順序と登録時／取得時の例外差を守る最小限の永続テストを検討する。
- 報告（未検証）: 要件との関係: requirements/05-local-runner.md:141はRunner通信ごとの最新認可と失効済み結果の拒否を要求するが、この候補は認可や通信処理には触れず、Owner形状の登録境界に限られる。

## Follow-up

- なし
