# Workshop Nasional Pusdi PSF Unpad | 17 December 2026
# All data are synthetic for teaching only; no external package required.
# Run in RStudio: Source (or run blocks sequentially).

# 1. 3^2 factorial experiment + 3 additional center-point batches
df <- expand.grid(x1 = -1:1, x2 = -1:1)
df <- rbind(df, data.frame(x1 = rep(0,3), x2 = rep(0,3)))
df$run <- seq_len(nrow(df))
df$HPMC <- 20 + 5*df$x1       # percent w/w
df$force <- 8 + 2*df$x2       # kN
df$Q1 <- c(44,34.5,29.5,40.5,30.5,28.5,36.5,30,28,32,30,31.5)
df$Q8 <- c(89,88.5,80.5,88,88,79.5,85.5,81.5,73,86,87,87.5)
print(df)
stopifnot(!anyNA(df), all(df$Q1 >= 0 & df$Q8 <= 100), all(df$Q1 <= df$Q8))
summary(df)
aggregate(cbind(Q1,Q8) ~ x1+x2, data=df, FUN=mean)

# 2. Second-order response surface models
m1 <- lm(Q1 ~ x1*x2 + I(x1^2) + I(x2^2), data=df)
m8 <- lm(Q8 ~ x1*x2 + I(x1^2) + I(x2^2), data=df)
summary(m1); anova(m1)
summary(m8); anova(m8)
par(mfrow=c(2,2)); plot(m1); par(mfrow=c(1,1))
# Lack-of-fit test relative to saturated design-point model.
# Repeated center batches provide pure error.
anova(m1, lm(Q1 ~ factor(x1)*factor(x2), data=df))
anova(m8, lm(Q8 ~ factor(x1)*factor(x2), data=df))

# 3. Prediction grid and contour
g <- expand.grid(x1=seq(-1,1,0.01), x2=seq(-1,1,0.01))
g$Q1 <- predict(m1, newdata=g)
g$Q8 <- predict(m8, newdata=g)
z1 <- matrix(g$Q1, nrow=length(unique(g$x1)))
filled.contour(unique(g$x1), unique(g$x2), z1,
               xlab="HPMC (coded)", ylab="Force (coded)",
               main="Predicted Q1 (%)")
# Individual and composite desirability: teaching choices, not specifications.
g$d1 <- pmax(0, 1-abs(g$Q1-30)/5)
g$d8 <- pmin(1, pmax(0,(g$Q8-85)/10))
g$D <- sqrt(g$d1*g$d8)
opt <- g[which.max(g$D),]
opt$HPMC <- 20+5*opt$x1
opt$force <- 8+2*opt$x2
print(opt)
print(predict(m1, opt, interval="prediction"))
print(predict(m8, opt, interval="prediction"))
zD <- matrix(g$D, nrow=length(unique(g$x1)))
filled.contour(unique(g$x1), unique(g$x2), zD,
               xlab="HPMC (coded)", ylab="Force (coded)",
               main="Composite desirability")

# 4. Release kinetics: one hypothetical mean profile (not a confirmed batch)
rel <- data.frame(t=c(0,1,2,3,4,6,8), Q=c(0,29,44,57,66,79,87))
plot(Q~t, data=rel, type="b", ylim=c(0,100),
     xlab="Time (h)", ylab="Cumulative release (%)")
d <- subset(rel,t>0)
m0 <- lm(Q ~ 0+t, data=d)
mf <- nls(Q ~ 100*(1-exp(-k*t)), data=d, start=list(k=.3))
mh <- lm(Q ~ 0+I(sqrt(t)), data=d)
models <- list(Zero=m0, First=mf, Higuchi=mh)
cmp <- data.frame(Model=names(models),
                  AIC=sapply(models,AIC),
                  RMSE=sapply(models,function(z) sqrt(mean(resid(z)^2))))
print(cmp[order(cmp$AIC),])
tt <- data.frame(t=seq(0,8,.05))
plot(Q~t, data=rel, ylim=c(0,110), xlab="Time (h)",
     ylab="Cumulative release (%)", pch=19)
for(i in seq_along(models)) lines(tt$t,predict(models[[i]],tt),
                                 col=i+1,lwd=2)
legend("bottomright", legend=names(models), col=2:4, lwd=2, bty="n")
# KP: early phase only, assumed ultimate release = 100%
kp <- lm(log(Q/100) ~ log(t), data=subset(d,Q<=60))
print(coef(kp)); print(exp(coef(kp)[1]))
# With only 3 early observations, exponent is exploratory.

# 5. Separate IR case: synthetic individual profiles for f2 practice
tm <- c(5,10,15,20,30,45)
rm <- c(20,40,58,73,88,96)
sm <- c(18,37,55,69,86,95)
offset <- seq(-2.75,2.75,by=.5)
ref <- outer(offset,rm,"+")
test <- outer(rev(offset),sm,"+")
colnames(ref) <- colnames(test) <- tm
Rbar <- colMeans(ref)
Tbar <- colMeans(test)
Rcv <- 100*apply(ref,2,sd)/Rbar
Tcv <- 100*apply(test,2,sd)/Tbar
idx <- seq_len(which(Rbar>85 | Tbar>85)[1])
f2 <- function(R,T) 50*log10(100/sqrt(1+mean((R-T)^2)))
print(data.frame(time=tm,R=Rbar,T=Tbar,CV_R=Rcv,CV_T=Tcv))
print(f2(Rbar[idx],Tbar[idx]))
matplot(tm,cbind(Rbar,Tbar),type="b",pch=c(19,17),lty=1,
        col=c("darkcyan","darkorange"),ylim=c(0,100),
        xlab="Time (min)",ylab="Mean dissolved (%)")
legend("bottomright",c("Reference","Test"),lty=1,pch=c(19,17),
       col=c("darkcyan","darkorange"),bty="n")
sessionInfo()
