# Map 版と Explore Evidence の照合整理

- Map Change承認の版照合を、識別、所属、版・種別、状態、Commit、更新番号の順に分けた。Explore Evidenceの再利用判定も、所属、Evidenceの識別・状態、世代、内容の順に分けた。従来の短絡順と拒否条件は維持した。
- Explore受入ファイルの未使用型importも削除した。公開されていた型の再exportは維持した。
- 変更前後の関連Unit 41件、変更後のテスト用TypeScript検査、対象ESLint、差分形式検査が成功した。反映後の`src`と`tests`は検証した候補に一致した。実DBのMap承認とExplore受入は最終一括検証に残る。
