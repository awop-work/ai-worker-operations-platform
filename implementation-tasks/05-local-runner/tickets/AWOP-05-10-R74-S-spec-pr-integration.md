# AWOP-05-10-R74-S: 仕様差分と最新MainのPR統合

- 状態：DONE
- 所有Repository：spec
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：c58c1b98
- Integration target：origin/main
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：親R74、正式Ticket一意性・通知修正保持
- 依存：なし

## 目的

現在の仕様・Ticket・Summaryと最新mainのAgent通知修正を保持したPRを準備する。

## Write Scope

- `.agents/coordination/`
- `.agents/skills/awop-ticket-create/`
- `.github/workflows/agent-tooling.yml`
- `scripts/agents/`
- `package.json`
- `tsconfig.agents-bootstrap.json`
- `docs/superpowers/`
- `requirements/08-maps.md`
- `implementation-tasks/05-local-runner/`
- `implementation-tasks/09-interface-and-artifacts/`
- `implementation-tasks/summaries/`
- `implementation-tasks/EXECUTION_ORDER.md`
- `acceptance-artifacts/pr-delivery-20261005/spec/`

## 受け入れ条件

- [x] 現在のlocal sourceと最新origin/mainを統合。RemoteのAgent bracketed-paste通知fix、bootstrap build、既存Ticket/Summaryを削除しない。現local変更は保存してから編集する。
- [x] MainのR54 demo/R55 task-read/R56 notification Ticketと現在のR54 auth/R55 chat/R56 processingはID衝突している。Main側の既存IDを保持し、現在local側の3つだけ`AWOP-05-10-R54-AUTH`、`AWOP-05-10-R55-CHAT`、`AWOP-05-10-R56-CHAT`へ文書上のID・filename・リンクを一貫して移行する。過去artifact directory/Source testのhistorical IDは変更せずaliasを明記する。既存DONE等の状態やACは勝手に変えない。
- [x] 必要な正式Summaryと要件・計画は保持。外部向け文書のCredential/Raw Log/ローカル絶対Pathは除去またはRepository相対Pathへ修正する。生成物は親のgitignoreにより除外済み。
- [x] `npm run check:agents`、`npm run agents -- --help`、リンク/ID整合、diff check成功。全差分取込結果をhandoff。Stage/Commit/Pushなし。

## 境界

CoordinatorがR74親/子と状態を更新中なので、`AWOP-05-10-R74*.md`はread-onlyで編集しない。領域README/EXECUTION_ORDERのR74行を保持。Runtime product source、DB、実AI、Host Sessionを変更しない。Sourceを現状保存してから3-way比較し、主にMain側だけの追加は保持する。Specだけのdocumentation/Agent tooling統合を担当する。

## 最終確認への引継ぎ

CoordinatorがREADME patchを適用済み。追加Source変更なしで最終差分・適用結果を確認し、handoff/checksumを更新してcompleted報告する。origin/main freshnessはCoordinatorが確認する。

## Coordinator受入確認

最終handoff・実差分・ID/リンク・Main修正保持・17件成功を確認。origin/mainを再fetchし81b1b287のまま確認。README patchは適用済み。140ファイルのchecksumに対応する統合を受入。
