# AWOP-09-07: 招待メールAdapterと送信境界

- 状態：READY
- 優先度：P0
- 見積もり：5人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 15.5
- 対応AC：AC-20、AC-21
- 依存：AWOP-02-05、AWOP-02-06

## 目的

Project情報を漏らさず、招待に必要な情報だけをメール配信サービスへ渡す。

## 対象

- [ ] 宛先、招待URL、Token、確認Codeの送信Payloadを定義する
- [ ] TokenとCodeをLogから伏せる
- [ ] 送信失敗と再送をInvite状態から分離して記録する

## 対象外

- メール配信事業者との契約
- Project名を含む通知メール

## Write Scope

- `src/control-server/invite/invite-lifecycle.ts`
- `tests/unit/invite-lifecycle.test.ts`
- `tests/integration/awop-09-07-invite-mail-adapter.test.ts`
- `implementation-tasks/summaries/AWOP-09-07/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

既存のInvite永続化Schema、API Route、外部メール事業者との接続設定、Project情報のPayload、Ticket statusは変更しない。既存の狭いMail Adapter境界を利用し、Fake Adapterで送信・失敗・再送を検証する。

## 受け入れ条件

- [ ] PayloadへProject名とProject内データを含めない
- [ ] 再送で古い確認Codeを有効に戻さない
- [ ] 外部接続前に事業者、宛先、送信項目の承認を得る

## 検証

- [ ] Fake AdapterによるPayload Test
- [ ] LogのSecret非記録Test
- [ ] 送信失敗と再送Test

## 実装メモ

初期リリースで必要な送信操作だけを持つ小さなAdapterにする。

## B-01反映

- B-01 Revision 1は`APPROVED`。招待URLは`https://awop.app`配下で生成し、TLSのDomainは`awop.app`とする。
- 招待メールでService名を表示する場合は`AWOP`、正式展開名は`AI Worker Operations Platform`を使う。Project名とProject内データは引き続き含めない。
- 承認Evidenceは`implementation-tasks/13-decisions/tickets/AWOP-13-13-b01-service-domain-decision.md`と`implementation-tasks/13-decisions/open-decisions.md`のB-01承認履歴を参照する。

## レビュー再開記録

PR #66のレビューで、Mail Delivery Recorderが任意かつ記録失敗を握り潰すため、Provider送信の成功・失敗履歴を失い得る指摘を受けた。要件09 §15.5の狭いPayload境界と§16.1の送信失敗・再試行を含む監査記録を満たすよう、Recorder未設定と記録失敗を成功扱いにしない境界、および再送時の重複を制御するTestを追加する。
