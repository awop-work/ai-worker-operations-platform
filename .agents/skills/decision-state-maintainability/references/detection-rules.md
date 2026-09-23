# 検出規則

個別の構文を禁止するためではなく、変更漏れ・読解負担・不正状態の原因を見つけるために使う。行数や分岐数は兆候であり、単独で不合格条件にしない。

## 1. Nested ternary / 条件構造の圧縮しすぎ

単純な値の二択は三項演算子でよい。次は負債候補とする。

- true側またはfalse側にさらに三項演算子がある。
- role、state、permission、workflow outcome等の業務判断を多段三項で決める。
- 三項の各枝にObject生成、副作用、fallback推測が入る。
- 同じ判定を理解するために複数の否定条件を頭の中で反転する必要がある。

修正時は `if` へ機械置換する前に、Decision Table、名前付きDecision、型による状態表現のどれが適切か比較する。

## 2. Boolean soup / 巨大条件式

次を同じ条件式に混ぜている場合は意味単位へ分ける。

- identity一致
- state／status
- permission／actor role
- version／generation
- null／presence
- retry／stale／replay

たとえば複数Recordの `projectId`、`taskId`、`claimId`、`sessionId` を一つのOR列で照合している場合、`sameProjectIdentity`、`sameTaskIdentity` 等の不変条件として説明できるか確認する。

## 3. 暗黙State Machine

以下はstate machineがfield集合へ埋没している兆候。

- `state`に加えて `pendingX`、`requiredX`、`lastX`、複数booleanが遷移を決める。
- nullable fieldの有無が別Stateを意味する。
- 許される組合せがコメントやif条件にしか書かれていない。
- 同じfield集合を複数Functionが独自に判定する。

候補State、許可遷移、terminal state、retryable stateを列挙し、不正な組合せを型またはconstructor／transition boundaryで作りにくくする。

## 4. 同じDecision軸・Type Codeの散在

`status`、`kind`、`choice`、`role`、`operation`等の同じ値に対する分岐が、request生成、validation、UI、persistence、result mapping等へ散る場合を確認する。

同じ値を扱っていても各境界のvalidationは残してよい。問題は、同じ業務判断を複数箇所で再実装し、新しい候補追加時に同期修正が必要になること。

同じDecision軸が3箇所以上へ現れることは強い調査シグナルだが、機械的な違反閾値にはしない。

## 5. Invalid stateを表現できる型

次を確認する。

- choiceごとに必要fieldが違うのに、1つの型へ大量のoptional fieldを置く。
- `true / false`だけでは何の許可・失敗か分からない。
- `string`同士でstateやoperationを受け渡し、組合せ制約が型にない。
- `status`と別booleanの組合せで同じ意味を二重表現する。

Choice固有payloadはdiscriminated union等で表し、Callerが不正な組合せを作れる範囲を減らす。

## 6. Optional / null / compatibility alias explosion

外部境界で複数の旧名称を受ける必要がある場合でも、内部表現は一つへ正規化する。

負債候補:

- 同じ概念に複数field名を同時に持つInput。
- `a ?? b ?? c` や `hasOwn(a) ? a : hasOwn(b) ? b : ...` が多数存在する。
- compatibility aliasがParserだけでなくDomain decisionまで到達する。
- forwarding method／export aliasが増え、canonical APIが分からない。

公開互換が必要なら、対象Consumer、終了条件、削除可能時期を確認する。未公開内部APIでは利用側を更新して旧aliasを残さない方を優先する。

## 7. Long Method / Large Class / Divergent Change

長さではなく変更理由を数える。

同じFunction／Class／Moduleに次が複数混ざる場合は分割候補。

- transport parsing
- authorization
- domain policy
- state transition
- DB query／mutation
- retry／reconciliation
- external I/O
- error translation
- view mapping

一つの業務Operationをatomicに行うため同居している処理は残せる。Transaction boundaryとFunction boundaryを同じものとして扱わない。

## 8. Knowledge Duplication / Scattered Business Rules

式が同一でなくても、同じ規則を複数箇所で知っていれば重複である。

例:

- 「このStateならClaimが必要」を複数Moduleで判定する。
- Human Gate choiceごとの必須fieldをUI、request builder、validatorが別々に定義する。
- stale判定のidentity集合を各workflowが個別に組み立てる。

規則所有者を決め、利用側はDecision Resultまたは明示された能力を受け取る。ただしSecurity boundaryごとの独立validationはKnowledge Duplicationと混同しない。

## 9. Mixed-level branching

一つの制御フロー内で、低水準のproperty存在確認、DB row整合性、業務Decision、retry、UI文言等が交互に現れると概要を追えない。

まずboundary parserでtyped snapshotを作り、その後のDecisionが低水準shapeを知らずに済むか確認する。

## 10. Accidental Complexity

要件上必要な複雑さと、実装が追加した複雑さを分ける。

必要な複雑さの例:

- stale Result拒否
- idempotency
- fail-closed authorization
- transaction atomicity
- reconnect時のauthoritative state照合

偶発的複雑さの例:

- 同じ値のaliasを各層で吸収する。
- 同じStateをboolean群から何度も復元する。
- 同じerror mappingを複数経路で再実装する。
- 1つのModuleへ新要件を追記し続け、別変更理由が混在する。

安全条件を削って短くするのではなく、安全条件を明示されたDecision／Invariantへ移す。