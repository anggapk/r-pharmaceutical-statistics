# Workshop Nasional Pusdi PSF Unpad | 17 Desember 2026
# Dataset tablet simulasi; 24 rerata batch independen.
# Jalankan blok secara berurutan menggunakan base R.

d <- data.frame(
 formula = factor(rep(c("A", "B", "C"), each=8)),
 batch = 1:24,
 hancur = c(6.8,7.2,7.5,7.1,6.9,7.6,7.0,7.4,
            8.1,8.7,8.2,8.9,8.4,8.6,8.0,8.5,
            9.0,9.6,9.3,9.8,9.1,9.7,9.4,9.2),
 keras = c(61,63,67,62,60,66,64,65,
           73,75,70,77,72,76,69,74,
           85,88,83,90,81,87,84,82)
)
print(aggregate(hancur~formula,d,function(x)c(n=length(x),mean=mean(x),sd=sd(x),median=median(x),min=min(x),max=max(x))))
print(t.test(hancur~formula, data=subset(d,formula %in% c("A","B"))))
fit<-aov(hancur~formula,data=d)
print(summary(fit)); print(TukeyHSD(fit))
print(cor.test(d$keras,d$hancur))
m<-lm(hancur~keras,data=d);print(summary(m));print(confint(m))
tab<-matrix(c(18,2,11,9), nrow=2,byrow=TRUE,dimnames=list(Formula=c("A","B"),Hasil=c("Lulus","Gagal")))
print(tab);print(fisher.test(tab))
print(hist(d$hancur,breaks=seq(6.5,10,0.5),plot=FALSE)$counts)
