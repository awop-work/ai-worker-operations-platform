# リファクタリング手順

構文を短くするのではなく、変更時に直す場所と保持すべき前提を減らす。

## 1. Parse -> Normalize -> Decide -> Effect

外部入力やDB projectionを扱う処理は、可能なら次の段階を区別する。

```text
untrusted / compatibility input
  -> parse + validate
  -> canonical typed snapshot
  -> pure decision / invariant check
  -> mutation or I/O plan
  -> effect
  -> stable result / error mapping
```

すべてを別Fileにする必要はない。重要なのはDecisionがalias名、property descriptor、Prisma row shape、HTTP detail等を知らずに読めること。

## 2. Decision Table

複数条件がoutcomeを決める場合、if順序を先に書かず、入力軸と結果を整理する。

| 条件 | 例 |
| --- | --- |
| 現在State | READY / WAITING / DONE |
| version | current / stale |
| identity | match / mismatch |
| actor | allowed / denied |
| 結果 | ALLOW / WAIT / REJECT |

優先順位が重要なら表またはDecision Resultに表す。表をそのまま巨大switchへ変換する必要はない。

## 3. Explicit State

複数fieldの組合せがLifecycleを表す場合、Stateごとに必要な値をまとめる。

```ts
type RotationState =
  | { kind: "AVAILABLE" }
  | { kind: "RENEWAL_REQUIRED" }
  | { kind: "PENDING_FINALIZE"; rotationHandle: string }
  | { kind: "REAUTHENTICATION_REQUIRED"; reason: ReasonCode };
```

実際のRepository言語・既存Contractに合わせる。型を増やすこと自体ではなく、不正組合せを減らすことが目的。

## 4. Decision Resultを先に作る

判断と副作用が絡む場合、まず副作用を持たないDecisionを返せないか検討する。

```text
evaluateResume(snapshot)
  -> RESUME_ALLOWED
  -> WAITING(reason)
  -> CANCELED_CLEANUP
  -> REJECTED(reason)
```

その後、orchestratorがDecisionに従ってDB／I/Oを行う。Authorizationやcurrent stateをEffect直前に再読込する要件がある場合は、そのauthoritative checkを省略しない。

## 5. Invariantへ名前を付ける

巨大boolean式は条件数を減らすためでなく、意味の境界を作るために分ける。

```text
sameProjectIdentity
sameTaskIdentity
sameClaimIdentity
sameRunnerSession
generationIsCurrent
```

各predicateが別々の業務規則なら無理に1つの`isValid`へまとめない。

## 6. Same-axis knowledgeを集約する

同じchoice／statusに対して複数箇所が必須fieldや遷移を知っている場合、次を比較する。

- discriminated union
- exhaustive mapping
- state transition function
- one canonical request builder
- one policy evaluator

UI label等の表示知識とServer authorizationを一つへ混ぜない。

## 7. Transactionを保ったまま分離する

Atomicityが必要な大きなtransactionでは、transaction自体を細切れにしない。

```text
transaction {
  snapshot = loadAuthoritativeSnapshot(tx)
  decision = evaluate(snapshot)
  plan = buildMutationPlan(snapshot, decision)
  persist(tx, plan)
}
```

Read順序、lock、isolation level、CAS条件、retry境界がcorrectnessに必要なら維持する。

## 8. Compatibility surfaceを縮める

aliasやwrapperを削る前にConsumerと公開Contractを検索する。残す場合も内部ではcanonical名一つへ収束させる。

forwarding methodやexport aliasが未公開内部用途だけなら、利用側と同時にcanonical APIへ移行する。公開互換ならdeprecated periodやmigration条件なしに削除しない。

## 9. Function / Module分割

分割単位は行数ではなく変更理由。

候補:

- `*-input.ts`: boundary parse / normalize
- `*-decision.ts`: pure domain decision
- `*-transaction.ts`: authoritative read + atomic persistence
- `*-error.ts`: boundary error translation

名前だけ違う薄いLayerを増やしたり、巨大Contextを各Layerへ横流しするなら分割しない。

### 分割しない判断

以下の場合は現状維持または局所的な説明変数・predicate抽出を優先する。

- Decisionが局所的で、変更理由も一つにまとまっている。
- 分割後も常に同時変更が必要で、別Fileを往復するだけになる。
- 新しい抽象化が現在1件の利用しかなく、具体的な次の変更要求もない。
- 移動に伴うpublic API、import、fixture、mock、test seamの増加が、減る読解負担を上回る。
- 既存の明示的なState MachineやDecision Resultが十分機能しており、構文上の長さだけが気になる。


## 10. 避ける置換

- nested ternary -> nested if に変えただけ。
- 100行のFunction -> 10個の`step1()`～`step10()`にして全定義を追わせる。
- if chain -> Strategy Class群に置換しただけでState所有者が変わらない。
- boolean群 -> 1つの巨大Config Objectへ移しただけ。
- duplicated business rule -> 表面的に似るだけの汎用helperへ過度にDRY化。
- 安全validationを「冗長」として削る。

改善後は、新しいstate／choice／operationを一つ追加するときの修正箇所を想定し、以前より局所化したか確認する。