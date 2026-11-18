# Protocol Package確認の重複Build

## 観測

現在のProtocol Sourceを使い捨てコピーへ移し、Node.js24.22.1でstrict Buildを含むnpm testが189/189成功、skip／fail／cancel／todoは0だった。登録／Finalizerの既存抽出とNode更新を含む65 SourceファイルのSHA-256は68ab4f84fd44478aae5596079335edda57781ac7765d87d0d2618a8448030625。

CIと同じnpm11.9.0を、親とprepare内のnpm双方に指定した。空のuser／global設定、scripts有効、offline、専用cacheの条件で比較した。既存依存の読み取りのみで、新たな取得や外部通信は行っていない。

| Package確認 | 追加Compiler回数 | wall秒 | user秒 | system秒 |
| --- | ---: | ---: | ---: | ---: |
| pack --dry-run | 1 | 1.87 | 2.96 | 0.38 |
| pack --dry-run --ignore-scripts | 0 | 0.32 | 0.34 | 0.07 |

68生成ファイルのbytes、70配布メンバーのpath／size／mode、tarball integrityは一致。公開prepare scriptは変更していない。先行のnpm11.19.1による同条件probeでも同じ結果だったが、CIへの判断には上表の11.9.0の結果を使う。全189 Testの不要な再実行は行わなかった。

## 採用範囲と限界

同じJobでnpm testがstrict／noEmitOnError Buildと全Testを完了した後に限り、Package確認を--ignore-scripts付きにする。Git Consumer用の公開prepareは維持する。Package検証自体は残す。独立noEmit削除の既存成果と合わせ、CIのCompilerを3回から1回へ減らす。

現在の登録Repositoryへ既存CI修正も合わせて反映し、契約抽出・Node更新と併存する候補を確認する。既存CI用Worktreeの差分は保持する。CommitやWorktreeの削除・Mergeは行わない。

局所比較であり、Hostedの待ち時間・Runner負荷や全体短縮率は未計測。この記録だけでフェーズ0／5や公開Contract整理全体を完了にしない。
