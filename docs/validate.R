library(metafor)
print(packageVersion("metafor"))
for (method in c("REML","DL")) {
  fit <- rma.uni(yi=c(0,2,4), vi=c(1,1,1), method=method)
  print(fit)
  stopifnot(abs(fit$tau2-3)<1e-6)
}
