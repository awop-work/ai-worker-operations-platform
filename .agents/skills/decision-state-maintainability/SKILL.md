---
name: decision-state-maintainability
description: 条件分岐・状態遷移・互換入力・巨大Workflowが複雑化した実装やレビューで、暗黙State Machine、nested ternary、Boolean soup、分岐散在、Knowledge Duplication、責務集中を検出し、挙動を保った構造改善を行う。
---

# Decision / State Maintainability

条件分岐の見た目だけを整えず、何を判断しているか、どの状態を表しているか、どの規則がどこに属するかを先に明らかにする。`readable-maintainable-code` と併用し、このSkillは特に分岐・状態・Decision・互換入力の複雑性を扱う。

## 適用する場面

次のいずれかが見える実装・改修・レビューで使う。

- nested ternary、多段 `if / else if`、長いAND／OR／NOT条件がある。
- 同じ `status`、`kind`、`choice`、`role`、`outcome` 等への分岐が複数箇所に散っている。
- 複数のboolean／nullable fieldの組合せで実質的な状態を表している。
- parse、validation、domain decision、I/O、transaction、error mappingが同じ長い処理に混在している。
- `unknown`、optional field、入力alias、fallback名が増え、canonical inputが分かりにくい。
- 1つのFunction／Class／Moduleが別々の変更理由を抱え、変更時に無関係な領域まで読む必要がある。
- 同じidentity／business invariantを複数箇所で再構築している。

単純な二択、局所的なguard、明確なexhaustive `switch`、要件上必要な防御的validationを、形式だけを理由に複雑化扱いしない。

## 進め方

1. 対象要件、入口、呼出元、Testを確認し、代表的な成功・失敗・stale・retry経路を追う。
2. [検出規則](references/detection-rules.md)で、分岐軸、暗黙State、重複知識、互換経路、責務混在を特定する。
3. Decisionごとに「入力／現在State／判断結果／副作用」を書き分ける。I/O結果そのものと、その結果をどう解釈するかを混同しない。
4. [リファクタリング手順](references/refactoring-playbook.md)から、最小の構造改善を選ぶ。Pattern名を使うこと自体を目的にしない。
5. [レビューと検証](references/review-and-validation.md)で、返却値だけでなく副作用、順序、原子性、retry、error priority、公開Contractを維持したか確認する。

## 必ず止めて見直す兆候

- 三項演算子のfalse側またはtrue側にさらに三項演算子が入り、業務上のstate／role／resultを決めている。
- 一つの条件式に複数のidentity、不在判定、状態判定、権限判定が混在し、条件名だけでは仕様を説明できない。
- 同じDecision軸を追加すると複数のFunction／Component／Layerを同期修正する必要がある。
- `flagA`、`flagB`、nullable field、pending field等の組合せによって許可状態が決まるが、有効な組合せが型に現れていない。
- compatibility aliasを増やすことでしか新旧Callerを扱えず、内部でも複数名称を保持している。
- 1つのtransactionやworkflowが原子性のために長いのではなく、parse、read、evaluate、plan、write、map errorまで一体化している。

これらは即座に別ClassやStrategyへ分割する命令ではない。根本のDecisionと状態所有者を特定し、現在より変更箇所と読解範囲が減る場合だけ構造を変える。

## 過剰修正を避ける

このSkillは全面的な再設計を要求しない。既存の単純な処理をPattern、Class、Layer、型へ機械的に置き換えない。

- 現在の変更範囲で具体的な読解負担・変更漏れRiskが確認できる箇所だけを改善する。
- 既存Functionの分割でFile数・移動・引数・薄いwrapperが増え、次の変更が楽にならない場合は分割しない。
- 一度しか使わない小さな条件を、再利用目的だけで抽象化しない。
- 将来の拡張だけを理由にStrategy、Factory、generic framework等を新設しない。
- 既存Testが対象挙動を十分に保護している場合、新しいcharacterization testを追加しない。
- Test数・Coverage・分岐数を品質目標にせず、変更Riskに対応する最小の検証を選ぶ。


## 改善の基本原則

- 外部入力は境界で一度だけcanonical formへ正規化し、内部へaliasを持ち込まない。
- 状態候補と遷移が業務上重要なら、boolean集合ではなくdiscriminated union、enum＋transition、明示Decision Result等で表す。
- 観測（read/parse）、判断（pure decision）、作用（DB/I/O/state mutation）を分離できる場合は分ける。
- 巨大条件は単に説明変数へ分割するのではなく、`sameTaskIdentity`、`isResumeEligible` 等の業務上の不変条件へまとめる。
- 同じDecisionを複数箇所で再構築せず、判断所有者を一つに定める。表示や境界validationまで無理に共有しない。
- Transactionの原子性は維持する。transaction callback内でもpureなsnapshot validationやmutation planを抽出できる。
- 互換alias・forwarding wrapperは現行Consumer、公開Contract、永続Data移行の根拠を確認し、不要なら利用側と同時に整理する。
- nested ternaryを単にnested `if`へ置換して完了としない。Decisionの意味と追加時の変更箇所が改善したかを見る。
- 永続State／Eventは監査・再送・再起動・復旧に不可欠な事実を正本として保持する。同じ正本から一意に導けるstatusや集計値を別の更新可能Stateとして増やす前に、必要なRead Model／Projectionか、同期ずれを生む重複保持かを判断する。Projectionが必要なら導出元と更新時点を明示し、Audit履歴や復旧Evidenceを削らない。

## 結果の出し方

レビューでは、箇所、観察事実、該当する負債、変更時のRisk、最小改善、検証方法を示す。同じ根本原因から派生したnested ternary、Long Method、Knowledge Duplication等を別々の件数として水増ししない。

実装修正では、変更前に維持する挙動を特定し、変更後に同じ入口から読み直す。新しい状態・Decisionを一つ追加するとき、修正箇所がどこになるかを説明できる状態を目標にする。