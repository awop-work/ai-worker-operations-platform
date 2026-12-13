---
name: readable-maintainable-code
description: 実装・改修・コードレビューで、変更箇所の保守性と可読性を判断する。7観点の全面評価は依頼された場合に行い、文章修正には使わない。
---

# 保守性・可読性の高いコード

今回誰が何を読む・変えるかを定め、仕様・呼出元・対象実装・Testから代表的な利用経路を追う。レビューだけなら指摘まで、改善の依頼ならScope内の変更と検証まで進める。

- 新規実装・改修は[実装時の判断](references/implementation-workflow.md)に沿って、影響する利用経路と責務を確認する。独立した処理が増える場合は[配置を比較](references/implementation-workflow.md#ファイル肥大化確認必須)し、変更で役割を失う[旧経路](references/implementation-workflow.md#不要コード確認必須)を点検する。
- 名称・役割・状態・参照・面積・階層・秩序の判断が必要なときは[7観点](references/seven-perspectives.md)の該当節を読む。7観点全体の評価を依頼された場合だけ全節を使う。
- 抽出・共通化・非同期処理等を変更するときは[変更とレビュー](references/change-and-review.md)の該当箇所で、維持すべき挙動と確認方法を選ぶ。
- 条件分岐、状態遷移、boolean／nullable field、互換alias、同じDecision軸の散在が複雑化している場合は[Decision / State Maintainability](../decision-state-maintainability/SKILL.md)を併用し、構文整理だけでなくDecisionと状態所有者を確認する。
- レビューでは、変更によって[責務が混在する箇所](references/change-and-review.md#ファイル肥大化のレビュー)や[不要になった処理](references/change-and-review.md#不要コードのレビュー)があれば、具体的な影響と根拠を示す。
- 責務・Data所有者・副作用・信頼境界を保つ。行数、名前の長さ、抽象化の数を合格点にしない。短くするために必要な失敗処理や契約を削らない。
- 既存要件の不備修正と構造改善を区別する。仮定だけで状態、代替処理、再試行、テストを増やさない。範囲の追加が必要なら発生経路、影響、既存の対策と追加費用を示して判断を求める。確認済みの欠陥や認可・整合性・再送・復旧の必須要件を後回しにしない。
- 自動生成されたClient・型・Prisma等の生成物は原則として直接編集せず、正本のSchema・契約・生成設定を修正して既存Commandで再生成し、公開Contractと利用側への影響を確認する。生成物の追跡・Commit要否はRepository固有の規則に従う。
- Guard節・説明変数・Commentは、評価順序や例外・後処理を維持しながら理解が改善する場合だけ増やす。明白な代入を言い換えるCommentや、一度きりの値のためだけの中間変数・Helperを機械的に追加しない。

指摘は箇所、観察した事実、読解負担または変更Risk、最小の改善、検証方法を示す。同じ原因を複数観点で重複計上せず、未計測の改善率を作らない。

明示的評価では各観点を確認済み・要対応・根拠付き現状維持・未確認・対象外に分け、合算採点しない。評価を返す前に[評価結果の書き方](references/change-and-review.md#評価結果の書き方)で優先順位とEvidenceを確認する。変更後は同じ利用経路を読み直し、意味と影響を追いやすくなったかを確認する。

中央の共通Skillとして管理する。提供された調査の出典と追加応用の区別は[出典と適用範囲](references/seven-perspectives.md#出典と適用範囲)に保持する。
