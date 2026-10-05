---
name: awop-ticket-create
description: AWOPの利用者依頼や調査結果を、要件・受け入れ条件・変更範囲・依存・検証方法のある正式チケットへ整理する。チケット作成、修正のチケット化、実装への引き継ぎに使う。
---

# AWOP Ticket Create

依頼を `implementation-tasks/` の正式Ticketとして保存し、後続の実装と受入が同じ根拠を使えるようにする。既存Ticketで同じ目的・Scopeを扱える場合は新設せず追記する。実装まで依頼されていれば、Ticket作成だけで終了せず、着手可能な範囲を進める。

## 依頼をTicketへ整理する

- [Ticket規約](../../../implementation-tasks/README.md)、[テンプレート](../../../implementation-tasks/_TICKET_TEMPLATE.md)、該当要件・ADR、対象領域READMEと実行順を確認する。要件と異なる現行コードを新しい仕様の根拠にしない。
- 依頼の目的、対象外、利用者から観測できるAC、所有Repository、Write Scope、依存、必要な検証を記載する。調査事実と採用する設計を区別する。既存の依頼・承認を引き継ぎ、同じ作業の承認を取り直さない。
- 対応する既存ID・未完了Ticket・実差分を検索し、重複IDや共有ファイルの同時予約を避ける。形式だけの子Ticketや同内容のTask JSONを作らない。
- Hostが正式Ticketから実行契約を読むため、テンプレートの「受け入れ条件」「Write Scope」を独立見出しにする。作成後は実際のTicket parserで着手条件を確認し、見た目だけでDispatch可能と判断しない。
- 複数Repositoryや5人日を超える成果は、[仕様抽出と分解](../awop-ticket-delivery/references/spec-and-decomposition.md)で親子の成果・依存を整理する。工数は見積もりとして記載し、根拠のないAC番号やDONE依存を作らない。
- ローカル検証と外部接続・配布・公開を分ける。Ticketは外部操作、認証情報の送信、破壊的操作を許可するものではない。

## 実装へ引き継ぐ

実装を依頼されている場合は [awop-ticket-delivery](../awop-ticket-delivery/SKILL.md) の該当手順へ接続する。既存Scope・依存・未承認Decisionを確認してREADYにし、正式Ticketを実行単位とする。必要な情報が既存要件と依頼から確定していれば、内部のチケット構成や実行方法の選択だけを理由に停止しない。

領域READMEと `EXECUTION_ORDER.md` の該当部分に参照と依存を同期する。Ticket本文のACが実装と検証の正本であり、別の設計書・計画書を形式的に複製しない。新しい仕様判断が必要なら、その具体的な判断事項だけを利用者へ確認する。

## 確認と報告

ID・リンク・依存・状態・Scope・ACの整合と `git diff --check` を確認する。WorkflowやAgent指示の接続を変えた場合は `npm run check:agents` と `npm run agents -- --help` を実行する。

作成したTicket、実装の着手状況、確認済みEvidenceと未確認の条件を報告する。Ticket作成やWorkerの終了だけでDONEにしない。Commit・Push・外部Issue登録は、その操作が依頼・許可されている場合だけ行う。
