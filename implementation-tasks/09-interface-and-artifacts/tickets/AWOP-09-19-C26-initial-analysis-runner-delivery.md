# AWOP-09-19-C26: 初期解析のRunner受領と冪等実行

- 状態：DONE
- 優先度：P1
- 見積もり：4人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8、13.11
- 対応AC：REQ-08-13.7、AWOP-09-19-C23、AWOP-09-19-C20
- 親：AWOP-09-19
- 依存：AWOP-09-19-C25、AWOP-05-05、AWOP-08-04
- 所有Repository：`awop-runner`

## 目的

認証済みRunner SessionでProject初期解析Commandを受領し、再送・再起動をまたいでも同じ`analysisBindingId`を重複実行しない。

## Write Scope

- `analysis-draft-message.ts`
- `analysis-draft-parser.ts`
- `analysis-draft-transport.ts`
- `operation-journal-contract.ts`
- `operation-journal.ts`
- `transport-session.ts`
- `runner-task-ingress.ts`
- `main.ts`
- `remote-cancel-production-host.ts`
- `initial-analysis/`
- `tests/unit/initial-analysis/`
- `tests/integration/awop-09-19-c26-initial-analysis-git.test.ts`
- `tests/unit/awop-05-05-transport-session/`
- `tsconfig.json`
- `tsconfig.test.json`
- `package.json`
- `package-lock.json`

## 対象

- [x] C25のCommandをSession／Runner／Project／Repository境界で検証して受領する
- [x] `analysisBindingId`を永続冪等キーとして、同じCommandの並行受領・再送・再起動後の照合を行う
- [x] Repository全体の読取専用解析から既存Analyzer Draft提出へ接続し、受領・失敗をC25 Resultで返す

## 対象外

- Control Planeの発行Queue・Browser API・DB、Web UI
- Git書込み、通常Taskの実行・状態変更、Source Code本文のControl Plane送信

## 受け入れ条件

- [x] 同じBindingの同一Commandは一つの実行へ収束し、完了済み結果を再送できる
- [x] 同じBindingでPayloadが異なるCommand、別Project／Repository／Runner、古いSession／Restore Generationを拒否する
- [x] Runner再起動・結果送信失敗後の再送でも重複解析を起こさず、受領／失敗の結果を照合できる
- [x] DraftにProject・Repository・Bindingの相関が残り、Taskを作らずread-onlyで解析する

## 検証

- [x] Fake Transport／Repositoryを用いたUnit・Integration Test、Typecheck、Build、`git diff --check`
- [x] 並行受領、再起動、結果再送、Payload不一致、Session交代の否定系Test

## 実装メモ

C25の公開契約、既存Runner Transport Session、Analyzer Draft Adapterを再利用する。永続Journalの保存先と再起動時の復旧は既存Runnerの方式へ合わせ、秘密値やローカルPathをResultへ含めない。Protocol Revisionの取得が必要なら、ローカルのGroup Branchを優先し、外部送信はCoordinatorの承認範囲で扱う。

## Dispatch準備

C25、AWOP-05-05、AWOP-08-04はDONE。Protocol公開Commit `651408c` はGitHubの既存Group Branchへfast-forwardで反映済み。Runner Group Branchには別のActive attemptがなく、現在のRunner packageは旧Protocol Revisionを指すため、C26で新Revisionへ更新する。Runnerの既存SourceはRepository RootのTypeScriptと`tests/unit`／`tests/integration`に置かれ、新規Directoryを使う場合は`tsconfig.json`へ含める必要があるためWrite Scopeを調整した。GitHub `awop-work/awop-protocol` の公開Commit `651408c` をnpm依存として読み取り取得し、Runnerのpackage/lockfileへ固定する操作は利用者が2026-09-26に明示許可済み。DBや外部書込みGateはなく、Worker-2／3がIDLEのため`none`／`runner`でREADY。

## Coordinator Review

- attempt-01のReportは17 PathとTypecheck・Unit 319件・Integration 40件・Build成功を報告した。最初の`_collect`はRoot file名の`*`パターンをWrite Scopeとして解釈せず、`analysis-draft-message.ts`を範囲外として停止した。Reportの全Pathを確認して既存のRoot fileとIntegration Testを具体Pathに補正し、同じReportを回収する。実差分の受入Reviewは回収後に行う。
- Scope補正後にattempt-01をcompletedとして回収した。通常の`awop-runner` Group Branchは開始commit `ff396a4`のままで、Reportにcommit SHAやRuntime Root外のPatch Artifactがないため実差分をReviewできない。17 PathのScope内変更をGroup BranchへcommitしてSHAを報告するよう依頼し、Ticketは`IN_PROGRESS`を維持する。
- attempt-02は`blocked`として回収したが、原因は共有Git object storeへの書込み拒否であり、要件・外部前提のBlockerではない。Group Branchは依然`ff396a4`で、OS上の`.git/objects`は所有Userに書込み権限がある。WorkerのSandbox制限を疑い、17 Path限定の`git add`／`git commit`を必要ならToolの権限昇格で再試行し、拒否された場合は秘密値を除いた正確なErrorとWorker作成のReview可能なPatchをRuntime Root外へ提出するよう依頼する。Ticketは`IN_PROGRESS`を維持する。
- attempt-03の17 Path commit `4087f23`を回収した。Scope内の実差分と差分checkを確認し、WorkerはTypecheck、Unit 321件、Integration 40件、Build成功を報告した。Coordinatorの独立`npm ci --offline`は共有npm Cacheの書込み拒否で開始できず、Test結果として数えない。実装の`initialAnalysis`はRunner ingressでoptionalで、installed Runner Compositionから渡す箇所が見当たらず、未設定時は`TRANSPORT_DEPENDENCY_UNAVAILABLE`になる。既存の実Production callerが渡す根拠を示すか、AWOP所有のRepository Bindingから安全なResolverを組み立ててinstalled経路へ接続する必要がある。またProject／Repository／Runner不一致のRunner側否定系と、Protocol新Revisionのclean install／lockfile integrityを確認する。必要なComposition修正に備え`remote-cancel-production-host.ts`をWrite Scopeへ追加する。
- attempt-04は`partial`として回収した。Workerはinstalled Runner Composition、Project／Repository／Runner不一致の否定系を5 Pathで追加し、Typecheck、Unit 324件、Integration 41件、Build、lockfileのProtocol `651408c`・integrity assertion成功を報告した。共有Git object／indexへの書込み拒否でcommitがなく、通常Group Branchは`4087f23`のまま。Node 24／npm 11のclean installはoffline Cache不足、online registryのDNS失敗で未完了だが、Ticket必須Gateではなく、未確認事項として残す。C11の混在差分を除いたC26の5 PathだけをRuntime Root外のPatchに固定し、`4087f23`への適用可能性とchecksumを確認してから差分Review・受入判断を続ける。npm registryへの再接続は依頼しない。
- attempt-05でWorkerがbase `4087f23`のC26専用5 Path Patch（SHA-256 `3532c0bac419d9875102a8599983e012aef3c816458d1b07d9790f62a9c6e87f`）と独立clone commit `678682e92c220c5117df7c6c26f286606804bc87`を提出した。CoordinatorはPatchのchecksum、`git apply --check`、commit parent、5 Path限定の差分、C11差分の不在を確認し、Worker commitを通常Repositoryへlocal fetchしてGroup Branchを`4087f23`から`678682e`へfast-forwardした。`ff396a4..678682e`の18 PathはWrite Scope内で差分check成功。Workerの同じ実装SnapshotでTypecheck、Unit 324件、Integration 41件、Build成功を確認した。Node 24／npm 11のclean installはCache／registry環境により未確認だがTicket必須Gateではなく、C27の統合時に依存再現性を確認する。
