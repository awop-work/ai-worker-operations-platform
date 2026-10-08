# AWOP-04-13-C8: Finalizer継続情報のJSONB再読込整合

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：requirements/04-workflow.md 7.3〜7.9
- 対応AC：AC-02、AC-08
- 親チケット：AWOP-04-13
- 依存：AWOP-04-13-C1
- 所有Repository：control-plane

## 目的

成功したFinalizer COMMITの継続情報をDB再読込後にも正しく検証し、通常callerからPUSHへ進める。内容改変を受理しない。

## 調査根拠

V1の正常工程は実COMMIT SUCCEEDEDとCP受理・再送DUPLICATEまで成功したが、次のPUSH claimはEMPTY。runner-finalizer-command-queue.tsは保存時とdispatchContinuation時にraw JSONのcomputePayloadDigestを使う。Coordinatorの専用DB SELECTによる合成JSONB往復はmeaningEqual=true、rawDigestMatches=false、canonicalDigestMatches=true。実V1の未達の閉じた診断はworker-1が担当する。本Ticketはqueue永続化の変更境界だけを担当する。

### 既存値の互換案に対するCoordinator確認

現在の変更案は、同じCommand identityとpayloadDigestを確認したserver-owned enqueueに限り、DBの継続情報全体のcanonical digestが再発行callerの完全な継続情報と一致した場合に、元digestをCAS条件とした限定修復を行うもの。この条件付き互換は許可する。Rowだけの自己照合でlegacyを受理せず、変更されたCaller／Payload／identityはConflictにする。missing／null／不正形式の保存digestをlegacyとして修復してはならない。旧sha256 digestの有効形式を確認し、これらの拒否・無変更を必要なUnitへ含める。dispatchContinuation単独ではlegacy値を勝手に書換えず、新正規形の一致だけを検証する。全体のhash関数・Schema・公開wireは変更しない。

## Write Scope

- src/control-server/persistence/runner-finalizer-command-queue.ts
- tests/unit/awop-04-13-finalizer-continuation-jsonb.test.ts
- dist/finalizer-continuation-jsonb-validation

## 対象

- [ ] JSONBキー順の変更だけで継続を拒否しない、保存・再送比較・再読込の一貫した最小正規化を実装する
- [ ] 変更前の拒否を再現し、同内容の順序変更と内容改変を区別する正負回帰を確認する
- [ ] V1へ渡すcompiled queue moduleとSourcehash／manifestを保持し、旧固定Snapshotを上書きしない

## 対象外

V1 Fixture、C1 workflow Source、Runner／Protocol、Schema／Migration、digest不一致の無条件無視、直接PUSH seed、外部Git／AI／サービス、Commit／Push。公開wireのcomputePayloadDigest全体を変更しない。

## 受け入れ条件

- [ ] JSONB再読込の同内容・正当な再送が正規callerへ渡り、内容・identityの改変は拒否される
- [ ] 型／限定Lint／必要な正負回帰が通り、独立compiled moduleをV1へ引き渡せる
- [ ] 既存永続digestへの影響を確認し、保存済み値を無条件に書換えたり、legacy不一致を検査なしで受理しない

## 検証

- [ ] 変更境界の型／Unit／diff、JSONB順序変更・改変・再送の必要ケース
- [ ] 正常COMMIT→PUSHの実DB結合はCoordinator／V1が新固定成果物で検証する。Workerは同じDB失敗を反復しない

## 実行Context

固定worker-3へ独立Scopeを割当。worker-1はV1 Fixtureと診断、worker-2のR1内容識別子修正は完成済み。現差分を保持し、queueに他者active writerがいないことを確認済み。生成SourceはTypeScriptだけ。新しいTask JSONは作らない。旧永続値への互換判断が必要なら具体的な変更案を先に返し、その待ち時間に正負回帰を先行する。途中compileや通知失敗だけでpartial終了せず、許可Scopeの修正・検証・Artifact引渡しまで同じ作業で進める。
