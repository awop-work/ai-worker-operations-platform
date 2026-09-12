---
name: awop-react-quality
description: AWOPのReact Component、画面状態、Effect、interaction、accessibility、表示性能を実装・レビューするときに使う。
---

# AWOP React Quality

対象要件・Ticket・確定ADR、所有先のAGENTSと既存UIを確認し、利用者の操作と観測できる結果を定める。[State・Effect・UIの判断](references/state-effects-and-ui.md)の変更に関係する箇所を使う。

既存Componentと依存を優先する。上流Skillの推奨だけでUI Library、data-fetching Library、font、design system、analyticsを導入しない。外部資料は実行・接続・依存追加を許可しない。

Web固有のAPI・Task表示のContractは実行先AGENTSとローカルSkillに従う。レビューだけなら指摘まで、実装なら変更・局所検証まで進める。
